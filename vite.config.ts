import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import {defineConfig} from 'vite';
import viteCompression from 'vite-plugin-compression';
import zlib from 'zlib';
import {ViteImageOptimizer} from 'vite-plugin-image-optimizer';

async function optimizeAndEmitWebpInDir(dir: string): Promise<void> {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await optimizeAndEmitWebpInDir(fullPath);
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (ext !== '.jpg' && ext !== '.jpeg' && ext !== '.png') {
      continue;
    }
    try {
      const inputBuffer = fs.readFileSync(fullPath);
      const optimizedBuffer =
        ext === '.png'
          ? await sharp(inputBuffer)
              .png({quality: 80, compressionLevel: 9, palette: true})
              .toBuffer()
          : await sharp(inputBuffer)
              .jpeg({quality: 80, mozjpeg: true})
              .toBuffer();

      if (optimizedBuffer.length < inputBuffer.length) {
        fs.writeFileSync(fullPath, optimizedBuffer);
      }

      const webpPath = fullPath.replace(/\.(png|jpe?g)$/i, '.webp');
      if (!fs.existsSync(webpPath)) {
        await sharp(inputBuffer).webp({quality: 80}).toFile(webpPath);
      }
    } catch {
      // Keep original asset if a malformed image fails optimization
    }
  }
}

function emitBrotliInDir(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      emitBrotliInDir(fullPath);
      continue;
    }
    if (!/\.(js|css|html|svg)$/i.test(entry.name)) continue;
    const raw = fs.readFileSync(fullPath);
    if (raw.length < 1024) continue;
    const br = zlib.brotliCompressSync(raw, {
      params: {[zlib.constants.BROTLI_PARAM_QUALITY]: 9},
    });
    fs.writeFileSync(`${fullPath}.br`, br);
  }
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      ViteImageOptimizer({
        includePublic: true,
        logStats: false,
        jpeg: {quality: 80},
        jpg: {quality: 80},
        png: {quality: 80},
        webp: {quality: 80},
      }),
      {
        ...viteCompression({
          algorithm: 'gzip',
          ext: '.gz',
          threshold: 1024,
          verbose: false,
        }),
        name: 'vite:compression-gzip',
      },
      // Copies src/assets into dist/, compresses raster assets at quality 80,
      // and generates .webp siblings for production content negotiation.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distSrcAssets = path.resolve(distDir, 'src/assets');
          const distPublicAssets = path.resolve(distDir, 'assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distSrcAssets, {recursive: true, force: true});
            await optimizeAndEmitWebpInDir(distSrcAssets);
          }
          if (fs.existsSync(distPublicAssets)) {
            await optimizeAndEmitWebpInDir(distPublicAssets);
          }
          emitBrotliInDir(distDir);
        },
      },
    ],
    build: {
      minify: 'terser' as const,
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (
              id.includes('node_modules/motion') ||
              id.includes('node_modules/framer-motion')
            ) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules')) {
              return 'vendor-misc';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
