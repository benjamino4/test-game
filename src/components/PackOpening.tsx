import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowLeft,
  Coins,
  Eye,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { PackBurstCanvas, PackBurstCanvasHandle } from './PackBurstCanvas';
import { SkillCard3D } from './SkillCard3D';
import { SkillCardData } from '../types';
import {
  clampPackPitch,
  computeTearSequenceMetrics,
  getCardEruptionVectors,
  getHighestRarity,
  getRarityFXProfile,
  isShowingBackFace,
} from '../utils/packEffects';

const CARD_PACK_IMAGE_URL =
  '/assets/aistudio/A_realistic_sealed_trading_card_pack_made_of_premium_foil_an_10a2c7d9.jpg';

const FOIL_PACK_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%, 0% 15%, 2.8% 7.5%, 1% 4%)';

const TOP_PEEL_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 25%, 88% 23%, 76% 26.5%, 60% 21.5%, 44% 26.5%, 28% 22%, 14% 26%, 0% 24%, 0% 15%, 2.8% 7.5%, 1% 4%)';

const BOTTOM_POUCH_CLIP =
  'polygon(0% 24%, 14% 26%, 28% 22%, 44% 26.5%, 60% 21.5%, 76% 26.5%, 88% 23%, 100% 25%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%)';

const PACK_IMAGE_CROP_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: '146%',
  height: '146%',
  maxWidth: 'none',
  left: '-22.6%',
  top: '-21.8%',
  objectFit: 'cover',
};

type PackStagePhase =
  | 'closed'
  | 'sealed'
  | 'tension'
  | 'seams_burst'
  | 'expansion'
  | 'revealed';

interface PackOpeningProps {
  onRipPack: () => Promise<SkillCardData[]> | SkillCardData[];
  onInspectCard?: (card: SkillCardData) => void;
}

interface BoosterPackBox3DProps {
  widthClass: string;
  packPhase: 'idle' | 'sealed' | 'tension' | 'seams_burst' | 'expansion';
  tearProgress: number;
  rarityColor: string;
  rarityGlow: string;
  prefersReducedMotion: boolean;
  onTearProgressChange?: (nextProgress: number, clientX: number, clientY: number) => void;
  onTearCommit?: () => void;
  onRotationChange?: (rotY: number) => void;
  externalFlipTrigger?: number;
  interactiveTearStrip?: boolean;
  compact?: boolean;
}

const BoosterPackBox3D: React.FC<BoosterPackBox3DProps> = ({
  widthClass,
  packPhase,
  tearProgress,
  rarityColor,
  rarityGlow,
  prefersReducedMotion,
  onTearProgressChange,
  onTearCommit,
  onRotationChange,
  externalFlipTrigger = 0,
  interactiveTearStrip = false,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rawRotY = useMotionValue(0);
  const rawRotX = useMotionValue(0);
  const smoothRotY = useSpring(rawRotY, { stiffness: 150, damping: 22, mass: 1.05 });
  const smoothRotX = useSpring(rawRotX, { stiffness: 150, damping: 22, mass: 1.0 });

  const [isDragging, setIsDragging] = useState(false);
  const [isTearingStrip, setIsTearingStrip] = useState(false);
  const [isBackFacing, setIsBackFacing] = useState(false);

  const onRotationChangeRef = useRef(onRotationChange);
  onRotationChangeRef.current = onRotationChange;
  const lastFlipTriggerRef = useRef(externalFlipTrigger);

  const dragRef = useRef({
    active: false,
    mode: 'rotate' as 'rotate' | 'tear',
    startX: 0,
    startY: 0,
    startRotY: 0,
    startRotX: 0,
    lastX: 0,
    vx: 0,
    moved: 0,
    tearStartX: 0,
  });

  const syncOrientation = (nextY: number) => {
    const nextBack = isShowingBackFace(nextY);
    setIsBackFacing((prev) => (prev === nextBack ? prev : nextBack));
    onRotationChangeRef.current?.(nextY);
  };

  // External flip trigger (for button click front <-> back toggle)
  useEffect(() => {
    if (externalFlipTrigger === lastFlipTriggerRef.current) return;
    lastFlipTriggerRef.current = externalFlipTrigger;
    const nextY = rawRotY.get() + 180;
    rawRotY.set(nextY);
    rawRotX.set(0);
    syncOrientation(nextY);
  }, [externalFlipTrigger, rawRotY, rawRotX]);

  // Snap pack cleanly forward during dramatic tear climax
  useEffect(() => {
    if (
      packPhase === 'tension' ||
      packPhase === 'seams_burst' ||
      packPhase === 'expansion'
    ) {
      const nearestFront = Math.round(rawRotY.get() / 360) * 360;
      rawRotY.set(nearestFront);
      rawRotX.set(0);
      syncOrientation(nearestFront);
    }
  }, [packPhase, rawRotY, rawRotX]);

  const glareBgPos = useTransform([smoothRotY, smoothRotX], ([ry, rx]: number[]) => {
    const gx = 50 + Math.sin((ry * Math.PI) / 180) * 58;
    const gy = 50 - Math.sin((rx * Math.PI) / 180) * 58;
    return `${gx}% ${gy}%`;
  });

  const leftRimShadowOpacity = useTransform(smoothRotY, (ry) => {
    const rad = (ry * Math.PI) / 180;
    return Math.min(0.55, Math.max(0, -Math.sin(rad) * 0.52));
  });

  const rightRimShadowOpacity = useTransform(smoothRotY, (ry) => {
    const rad = (ry * Math.PI) / 180;
    return Math.min(0.55, Math.max(0, Math.sin(rad) * 0.52));
  });

  const tearMetrics = computeTearSequenceMetrics(tearProgress);
  const halfDepth = compact ? 7 : 10;
  const sideWidth = compact ? 14 : 20;

  const isSeparated = packPhase === 'seams_burst' || packPhase === 'expansion';
  const showSearingLaser =
    packPhase === 'tension' || tearMetrics.progress > 0.03;

  const canRotateFreely = packPhase === 'idle' || packPhase === 'sealed';

  const handleBodyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canRotateFreely) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      mode: 'rotate',
      startX: e.clientX,
      startY: e.clientY,
      startRotY: rawRotY.get(),
      startRotX: rawRotX.get(),
      lastX: e.clientX,
      vx: 0,
      moved: 0,
      tearStartX: e.clientX,
    };
  };

  const handleTearStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveTearStrip || packPhase !== 'sealed') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsTearingStrip(true);
    dragRef.current = {
      active: true,
      mode: 'tear',
      startX: e.clientX,
      startY: e.clientY,
      startRotY: rawRotY.get(),
      startRotX: rawRotX.get(),
      lastX: e.clientX,
      vx: 0,
      moved: 0,
      tearStartX: e.clientX,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;

    if (dragRef.current.mode === 'tear') {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect?.width || 200;
      const dist = Math.abs(e.clientX - dragRef.current.tearStartX);
      const nextProgress = Math.max(0.06, Math.min(1, dist / (width * 0.78)));
      dragRef.current.moved = dist;
      onTearProgressChange?.(nextProgress, e.clientX, e.clientY);
      return;
    }

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.vx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.moved = Math.hypot(dx, dy);

    const nextY = dragRef.current.startRotY + dx * 0.85;
    const nextX = clampPackPitch(dragRef.current.startRotX - dy * 0.55, 42);
    rawRotY.set(nextY);
    rawRotX.set(nextX);
    syncOrientation(nextY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const mode = dragRef.current.mode;
    const moved = dragRef.current.moved;
    const vx = dragRef.current.vx;
    dragRef.current.active = false;
    setIsDragging(false);
    setIsTearingStrip(false);

    if (mode === 'tear') {
      if (moved < 10 || tearProgress >= 0.42) {
        onTearCommit?.();
      } else {
        onTearProgressChange?.(0, e.clientX, e.clientY);
      }
      return;
    }

    // Apply weighted spring inertia on release
    const inertiaY = rawRotY.get() + vx * 3.2;
    rawRotY.set(inertiaY);
    rawRotX.set(0);
    syncOrientation(inertiaY);
  };

  return (
    <div
      ref={containerRef}
      style={{ perspective: '1250px' }}
      className={`relative ${widthClass} aspect-[2/3] select-none`}
    >
      {/* Kinetic Vibration & Swell Wrapper */}
      <motion.div
        animate={
          packPhase === 'tension' && !prefersReducedMotion
            ? {
                x: [-3, 4, -6, 7, -8, 8, -4, 0],
                y: [1, -2, 3, -3, 2, -2, 0],
                rotateZ: [-1.4, 1.8, -2.6, 2.8, -2.2, 1.4, 0],
                scale: [1, 1.02, 1.04, 1.06, 1.08],
              }
            : packPhase === 'expansion'
              ? {
                  scale: [1.08, 1.16, 1.24, 0.72],
                  opacity: [1, 1, 1, 0],
                }
              : {
                  x: 0,
                  y: 0,
                  rotateZ: 0,
                  scale: tearMetrics.swellScale,
                  opacity: 1,
                }
        }
        transition={
          packPhase === 'tension'
            ? { duration: 0.9, ease: 'easeInOut', repeat: Infinity }
            : packPhase === 'expansion'
              ? { duration: 0.9, times: [0, 0.55, 0.74, 1], ease: [0.16, 1, 0.3, 1] }
              : { type: 'spring', stiffness: 280, damping: 22 }
        }
        style={{ transformStyle: 'preserve-3d' }}
        className="relative w-full h-full"
      >
        {/* Blinding Interior Star Stream Core Light During Seams Burst & Expansion */}
        {isSeparated && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleX: 0.3, scaleY: 0.4 }}
              animate={{
                opacity: [0, 1, 0.92],
                scaleX: [0.4, 1.25, 1.1],
                scaleY: [0.4, 1.95, 1.65],
              }}
              transition={{ duration: 0.52, ease: 'easeOut' }}
              style={{
                background: `radial-gradient(ellipse at center, #ffffff 0%, ${rarityColor} 45%, transparent 76%)`,
                boxShadow: `0 0 48px 16px ${rarityGlow}`,
              }}
              className="pointer-events-none absolute top-[18%] -inset-x-5 h-16 rounded-full blur-md z-10"
            />
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleY: 0.2 }}
              animate={{ opacity: [0, 0.95, 0.58], scaleY: [0.25, 1.85, 2.2] }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              style={{
                background: `linear-gradient(to top, ${rarityColor}cc, rgba(255,255,255,0.72), transparent)`,
              }}
              className="pointer-events-none absolute -top-32 inset-x-2 h-44 blur-xl z-10 origin-bottom"
            />
          </>
        )}

        {/* Interactive 3D Box Mesh */}
        <motion.div
          data-testid="booster-pack-3d-mesh"
          data-back-facing={isBackFacing ? 'true' : 'false'}
          onPointerDown={handleBodyPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            rotateY: smoothRotY,
            rotateX: smoothRotX,
            transformStyle: 'preserve-3d',
          }}
          className={`relative w-full h-full touch-none gpu-accelerated ${
            canRotateFreely
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'pointer-events-none'
          }`}
        >
          {/* LEFT SPINE EDGE (-X wall with 18-20px real box depth) */}
          <div
            aria-hidden="true"
            style={{
              width: `${sideWidth}px`,
              left: `${-halfDepth}px`,
              top: '7%',
              height: '86%',
              transform: `rotateY(-90deg)`,
              background:
                'linear-gradient(180deg, #52525b 0%, #7f1d1d 18%, #18181b 50%, #7f1d1d 82%, #3f3f46 100%)',
              boxShadow: 'inset 0 0 6px rgba(255,255,255,0.3)',
            }}
            className="pointer-events-none absolute border-y border-red-400/35"
          />

          {/* RIGHT SPINE EDGE (+X wall) */}
          <div
            aria-hidden="true"
            style={{
              width: `${sideWidth}px`,
              right: `${-halfDepth}px`,
              top: '7%',
              height: '86%',
              transform: `rotateY(90deg)`,
              background:
                'linear-gradient(180deg, #52525b 0%, #991b1b 18%, #18181b 50%, #991b1b 82%, #3f3f46 100%)',
              boxShadow: 'inset 0 0 6px rgba(255,255,255,0.35)',
            }}
            className="pointer-events-none absolute border-y border-red-400/35"
          />

          {/* TOP & BOTTOM CRIMPED FOIL END CAPS */}
          {!isSeparated && (
            <div
              aria-hidden="true"
              style={{
                height: `${sideWidth}px`,
                top: `${-halfDepth}px`,
                left: '4%',
                width: '92%',
                transform: 'rotateX(90deg)',
                backgroundImage:
                  'repeating-linear-gradient(90deg, #27272a 0px, #71717a 2px, #18181b 4px)',
              }}
              className="pointer-events-none absolute border-x border-white/25"
            />
          )}
          <div
            aria-hidden="true"
            style={{
              height: `${sideWidth}px`,
              bottom: `${-halfDepth}px`,
              left: '4%',
              width: '92%',
              transform: 'rotateX(-90deg)',
              backgroundImage:
                'repeating-linear-gradient(90deg, #27272a 0px, #71717a 2px, #18181b 4px)',
            }}
            className="pointer-events-none absolute border-x border-white/25"
          />

          {/* FRONT FACE (+Z = +halfDepth) */}
          <div
            style={{
              transform: `translateZ(${halfDepth}px)`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transformStyle: 'preserve-3d',
            }}
            className="absolute inset-0"
          >
            {/* Main Foil Body */}
            <div
              style={{
                clipPath: isSeparated ? BOTTOM_POUCH_CLIP : FOIL_PACK_CLIP,
                filter:
                  'drop-shadow(0 18px 26px rgba(0,0,0,0.9)) drop-shadow(0 0 18px rgba(220,38,38,0.35))',
              }}
              className="relative w-full h-full overflow-hidden bg-zinc-950"
            >
              <img
                src={CARD_PACK_IMAGE_URL}
                alt="Sealed Abyssal Foil Card Pack Front"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                draggable={false}
                style={PACK_IMAGE_CROP_STYLE}
                className="select-none pointer-events-none"
              />

              {/* Top & Bottom Foil Crimp Ridges */}
              <div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 2px, transparent 2px, transparent 5px)',
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-[5.5%] opacity-75"
              />
              <div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 5px)',
                }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[4.5%] opacity-70"
              />

              {/* Dynamic Specular Foil Glare + Rim Shadows */}
              <motion.div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    'linear-gradient(112deg, transparent 16%, rgba(255,255,255,0.58) 28%, rgba(248,113,113,0.22) 36%, transparent 48%)',
                  backgroundSize: '250% 250%',
                  backgroundPosition: glareBgPos,
                  mixBlendMode: 'overlay',
                }}
                className="pointer-events-none absolute inset-0 z-10"
              />
              <motion.div
                aria-hidden="true"
                style={{
                  opacity: leftRimShadowOpacity,
                  background:
                    'linear-gradient(to right, rgba(0,0,0,0.85), transparent 45%)',
                }}
                className="pointer-events-none absolute inset-0 z-10"
              />
              <motion.div
                aria-hidden="true"
                style={{
                  opacity: rightRimShadowOpacity,
                  background:
                    'linear-gradient(to left, rgba(0,0,0,0.85), transparent 45%)',
                }}
                className="pointer-events-none absolute inset-0 z-10"
              />

              {/* Torn Lip Rim Glow when Open */}
              {isSeparated && (
                <div
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(to bottom, #ffffff 0%, ${rarityColor} 16%, transparent 34%)`,
                  }}
                  className="pointer-events-none absolute inset-x-0 top-[21%] h-10 opacity-90 mix-blend-screen z-20"
                />
              )}

              {/* Serrated Tear Strip Track & Active Energy Cracks */}
              {!isSeparated && (
                <div className="pointer-events-none absolute inset-x-0 top-[21.5%] h-5 flex items-center z-20">
                  {/* Dashed Serrated Guide */}
                  <div
                    className="w-full h-[2px] opacity-80"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, rgba(255,255,255,0.8) 0px, rgba(255,255,255,0.8) 5px, transparent 5px, transparent 10px)',
                    }}
                  />
                  {/* Searing Tear Line Filling 0->100% */}
                  {showSearingLaser && (
                    <div
                      style={{
                        width: `${Math.max(8, tearMetrics.cutLinePercent)}%`,
                        boxShadow: `0 0 18px #ffffff, 0 0 34px ${rarityColor}`,
                        opacity: tearMetrics.seamLeakOpacity,
                      }}
                      className="absolute left-0 h-[4px] rounded-full bg-gradient-to-r from-red-400 via-white to-amber-300"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Interactive Swipe-to-Tear Collar Hitbox (On Sealed Full-Stage Pack) */}
            {interactiveTearStrip && packPhase === 'sealed' && (
              <div
                data-testid="tear-strip-zone"
                role="slider"
                aria-label="Swipe across top seal to tear open pack"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={tearMetrics.chargePct}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTearCommit?.();
                  }
                }}
                onPointerDown={handleTearStripPointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className={`absolute inset-x-0 top-[14%] h-[19%] z-30 flex items-center justify-center touch-none ${
                  isTearingStrip ? 'cursor-grabbing' : 'cursor-ew-resize'
                }`}
              >
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 border border-red-400/60 text-[9px] font-mono font-bold uppercase tracking-wider text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.55)] pointer-events-none">
                  <Scissors className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                  {tearProgress > 0.05
                    ? `Slicing ${tearMetrics.chargePct}%`
                    : 'Swipe to Tear'}
                </span>
              </div>
            )}

            {/* 3D Peeling Top Foil Strip Curling Away on Seams Burst */}
            {isSeparated && (
              <motion.div
                key="top-peel-flap-3d"
                initial={{ x: 0, y: 0, rotateX: 0, rotateZ: 0, opacity: 1 }}
                animate={
                  prefersReducedMotion
                    ? { y: -55, opacity: 0 }
                    : {
                        x: [0, 26, 130],
                        y: [0, -34, -155],
                        rotateX: [0, -68, -155],
                        rotateZ: [0, -14, -32],
                        opacity: [1, 1, 0],
                      }
                }
                transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  clipPath: TOP_PEEL_CLIP,
                  transformOrigin: '88% 22%',
                  transformStyle: 'preserve-3d',
                }}
                className="pointer-events-none absolute inset-0 overflow-hidden bg-zinc-900 z-30"
              >
                <img
                  src={CARD_PACK_IMAGE_URL}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={PACK_IMAGE_CROP_STYLE}
                  className="pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      'linear-gradient(125deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.92) 45%, rgba(248,113,113,0.7) 100%)',
                  }}
                  className="absolute inset-0 mix-blend-screen"
                />
              </motion.div>
            )}
          </div>

          {/* BACK FACE (Rotated 180deg, +halfDepth Z along back normal) */}
          <div
            data-testid="booster-pack-back-face"
            style={{
              transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              clipPath: isSeparated ? BOTTOM_POUCH_CLIP : FOIL_PACK_CLIP,
              background:
                'linear-gradient(155deg, #1b0b12 0%, #0d0a10 42%, #190910 75%, #27111a 100%)',
            }}
            className="absolute inset-0 overflow-hidden border border-red-400/35 flex flex-col justify-between p-3 text-white"
          >
            {/* Top & Bottom Crimped Metal Ridges */}
            <div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 2px, transparent 2px, transparent 5px)',
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[5.5%] opacity-75"
            />
            <div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 5px)',
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[4.5%] opacity-70"
            />

            {/* Foil Back Glare & Central Embossed Seam */}
            <motion.div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'linear-gradient(112deg, transparent 16%, rgba(255,255,255,0.48) 28%, rgba(251,191,36,0.22) 38%, transparent 50%)',
                backgroundSize: '250% 250%',
                backgroundPosition: glareBgPos,
                mixBlendMode: 'overlay',
              }}
              className="pointer-events-none absolute inset-0 z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-transparent via-red-400/35 to-transparent"
            />

            {/* Top Dokkaebi Stamp */}
            <div className="relative z-10 mt-2 flex items-center justify-between gap-1 border-b border-red-400/30 pb-1.5">
              <div className="min-w-0">
                <p
                  className={`font-mono font-black uppercase tracking-[0.18em] text-red-300 ${
                    compact ? 'text-[6px]' : 'text-[8px]'
                  }`}
                >
                  DOKKAEBI SEAL
                </p>
                <p
                  className={`font-bold text-white/80 truncate ${
                    compact ? 'text-[7px]' : 'text-[9px]'
                  }`}
                >
                  BUREAU ARCHIVE · SERIES IV
                </p>
              </div>
              <span className="shrink-0 px-1.5 py-0.5 rounded border border-amber-300/50 bg-amber-950/60 font-mono text-[6px] font-bold text-amber-200 uppercase">
                3 CARDS
              </span>
            </div>

            {/* Center Drop-Rate Odds & Star Stream Lore */}
            <div className="relative z-10 my-auto space-y-1.5 rounded-lg bg-black/75 border border-white/15 p-2">
              <p
                className={`font-mono font-bold uppercase tracking-wider text-amber-300 ${
                  compact ? 'text-[6px]' : 'text-[7.5px]'
                }`}
              >
                DROP PROBABILITY LEDGER
              </p>
              <div
                className={`grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono tabular-nums ${
                  compact ? 'text-[6px]' : 'text-[7.5px]'
                }`}
              >
                <span className="text-amber-300">Mythic · 6%</span>
                <span className="text-fuchsia-300">Epic · 16%</span>
                <span className="text-sky-300">Rare · 33%</span>
                <span className="text-emerald-300">Common · 45%</span>
              </div>
              <p
                className={`text-white/60 leading-snug pt-1 border-t border-white/10 ${
                  compact ? 'text-[5.5px] line-clamp-2' : 'text-[7px]'
                }`}
              >
                Forged under Star Stream decree. Contains forbidden tactical stigmas &amp; rare cursed anomalies.
              </p>
            </div>

            {/* Bottom Runic Serial & Foil Barcode */}
            <div className="relative z-10 mb-1.5 space-y-1">
              <div className="flex items-center justify-between font-mono text-[6px] text-white/60">
                <span>SS-7349-ABYSS</span>
                <span className="text-rose-300 font-bold">SEALED FOIL</span>
              </div>
              <div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.65) 0px, rgba(255,255,255,0.65) 1.5px, transparent 1.5px, transparent 3.5px, rgba(255,255,255,0.45) 3.5px, rgba(255,255,255,0.45) 4.5px, transparent 4.5px, transparent 7px)',
                }}
                className="h-2.5 w-full rounded-sm opacity-75"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export const PackOpening: React.FC<PackOpeningProps> = ({
  onRipPack,
  onInspectCard,
}) => {
  const [phase, setPhase] = useState<PackStagePhase>('closed');
  const [pulledCards, setPulledCards] = useState<SkillCardData[]>([]);
  const [revealedCardIds, setRevealedCardIds] = useState<string[]>([]);
  const [tearProgress, setTearProgress] = useState(0);
  const [isHoldingRip, setIsHoldingRip] = useState(false);
  const [isScreenShaking, setIsScreenShaking] = useState(false);
  const [hitStopFlash, setHitStopFlash] = useState(false);
  const [shelfFlipTick, setShelfFlipTick] = useState(0);
  const [stageFlipTick, setStageFlipTick] = useState(0);
  const [shelfBackFacing, setShelfBackFacing] = useState(false);
  const [stageBackFacing, setStageBackFacing] = useState(false);

  const timersRef = useRef<number[]>([]);
  const holdRafRef = useRef<number | null>(null);
  const ripCommittedRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const burstCanvasRef = useRef<PackBurstCanvasHandle>(null);
  const prefersReducedMotion = useReducedMotion();

  const isOverlayOpen = phase !== 'closed';
  const peakRarity = getHighestRarity(pulledCards);
  const rarityFx = getRarityFXProfile(peakRarity);
  const tearMetrics = computeTearSequenceMetrics(tearProgress);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const stopHoldLoop = () => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setIsHoldingRip(false);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopHoldLoop();
    };
  }, []);

  const getStageCenter = () => {
    const el = stageRef.current;
    if (!el) {
      return { cx: window.innerWidth / 2, cy: window.innerHeight * 0.44 };
    }
    const rect = el.getBoundingClientRect();
    return { cx: rect.width / 2, cy: rect.height * 0.42 };
  };

  const openPackStage = () => {
    clearTimers();
    stopHoldLoop();
    burstCanvasRef.current?.clear();
    ripCommittedRef.current = false;
    setIsScreenShaking(false);
    setHitStopFlash(false);
    setTearProgress(0);
    setPulledCards([]);
    setRevealedCardIds([]);
    setStageBackFacing(false);
    setPhase('sealed');
  };

  // Multi-Stage Dramatic Build-Up (~2.85–3.1s total across Tension -> Seams Burst -> Expansion -> Face-Down Cards)
  const commitRipSequence = async () => {
    if (ripCommittedRef.current) return;
    ripCommittedRef.current = true;
    stopHoldLoop();

    setTearProgress(1);
    setPhase('tension');

    // Stage 1: Escalating tension sparks + ambient embers
    const sparkInterval = window.setInterval(() => {
      if (prefersReducedMotion) return;
      const { cx, cy } = getStageCenter();
      burstCanvasRef.current?.spawnSeamSparks(cx, cy - 48);
      burstCanvasRef.current?.spawnAmbientEmbers('Mythic', cx, cy - 40);
    }, 220);
    timersRef.current.push(sparkInterval);

    try {
      const cardsPromise = Promise.resolve(onRipPack());
      const tensionDuration = prefersReducedMotion ? 150 : 950;
      const minTensionPromise = new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, tensionDuration);
        timersRef.current.push(id);
      });

      const [cards] = await Promise.all([cardsPromise, minTensionPromise]);
      window.clearInterval(sparkInterval);
      const resolvedRarity = getHighestRarity(cards);

      setPulledCards(cards);
      setRevealedCardIds([]);

      // Stage 2: The Seams Burst (top strip peels away + blinding rarity light beam)
      setPhase('seams_burst');
      if (!prefersReducedMotion) {
        setIsScreenShaking(true);
        const { cx, cy } = getStageCenter();
        burstCanvasRef.current?.spawnAmbientEmbers(resolvedRarity, cx, cy - 42);
        const shakeStop = window.setTimeout(() => setIsScreenShaking(false), 450);
        timersRef.current.push(shakeStop);
      }

      // Stage 3: Slow-Motion Expansion, Hit-Stop Pause & Shockwave Burst
      const expansionTimer = window.setTimeout(() => {
        setPhase('expansion');
        if (!prefersReducedMotion) {
          const hitStopTimer = window.setTimeout(() => {
            setHitStopFlash(true);
            setIsScreenShaking(true);
            const { cx, cy } = getStageCenter();
            burstCanvasRef.current?.spawnPackBurst(resolvedRarity, cx, cy - 26);

            const clearFlash = window.setTimeout(() => {
              setHitStopFlash(false);
              setIsScreenShaking(false);
            }, 340);
            timersRef.current.push(clearFlash);
          }, 520);
          timersRef.current.push(hitStopTimer);
        }
      }, prefersReducedMotion ? 140 : 950);

      // Stage 4: Fanned Face-Down Card Emergence
      const revealTimer = window.setTimeout(() => {
        setPhase('revealed');
      }, prefersReducedMotion ? 280 : 1900);

      timersRef.current.push(expansionTimer, revealTimer);
    } catch {
      window.clearInterval(sparkInterval);
      clearTimers();
      burstCanvasRef.current?.clear();
      ripCommittedRef.current = false;
      setIsScreenShaking(false);
      setHitStopFlash(false);
      setPhase('closed');
    }
  };

  const handleHoldRipStart = () => {
    if (phase !== 'sealed' || ripCommittedRef.current) return;
    setIsHoldingRip(true);
    let current = tearProgress;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      current = Math.min(1, current + dt * 1.45);
      setTearProgress(current);

      if (!prefersReducedMotion && Math.random() < 0.35) {
        const { cx, cy } = getStageCenter();
        burstCanvasRef.current?.spawnSeamSparks(cx, cy - 48);
      }

      if (current >= 0.72) {
        stopHoldLoop();
        void commitRipSequence();
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  };

  const handleHoldRipEnd = () => {
    if (!isHoldingRip) return;
    stopHoldLoop();
    if (tearProgress >= 0.42) {
      void commitRipSequence();
    } else {
      // Smooth tap click starts slow-burn auto tear too so single click works cleanly
      void commitRipSequence();
    }
  };

  const handleRevealSingleCard = (card: SkillCardData, rect?: DOMRect) => {
    setRevealedCardIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
    if (!prefersReducedMotion && stageRef.current) {
      const stageRect = stageRef.current.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 - stageRect.left : stageRect.width / 2;
      const cy = rect ? rect.top + rect.height / 2 - stageRect.top : stageRect.height / 2;
      burstCanvasRef.current?.spawnCardFlipBurst(
        getHighestRarity([card]),
        cx,
        cy
      );
    }
  };

  const handleRevealAllCards = () => {
    const unrevealed = pulledCards.filter((c) => !revealedCardIds.includes(c.id));
    unrevealed.forEach((card, idx) => {
      const id = window.setTimeout(() => {
        setRevealedCardIds((prev) =>
          prev.includes(card.id) ? prev : [...prev, card.id]
        );
        if (!prefersReducedMotion) {
          const { cx, cy } = getStageCenter();
          burstCanvasRef.current?.spawnCardFlipBurst(
            getHighestRarity([card]),
            cx + (idx - 1) * 90,
            cy
          );
        }
      }, prefersReducedMotion ? 0 : idx * 140);
      timersRef.current.push(id);
    });
  };

  const handleCloseStage = () => {
    clearTimers();
    stopHoldLoop();
    burstCanvasRef.current?.clear();
    ripCommittedRef.current = false;
    setIsScreenShaking(false);
    setHitStopFlash(false);
    setTearProgress(0);
    setPhase('closed');
    setPulledCards([]);
    setRevealedCardIds([]);
  };

  const allRevealed =
    pulledCards.length > 0 &&
    pulledCards.every((c) => revealedCardIds.includes(c.id));

  const showPackBoxInStage =
    phase === 'sealed' ||
    phase === 'tension' ||
    phase === 'seams_burst' ||
    phase === 'expansion';

  const ceremonyOverlay = (
    <AnimatePresence>
      {isOverlayOpen && (
        <motion.div
          ref={stageRef}
          data-pack-phase={phase}
          role="dialog"
          aria-modal="true"
          aria-label="3D Abyssal Foil Skill Pack Opening"
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            x: isScreenShaking ? [-9, 9, -7, 6, -3, 0] : 0,
            y: isScreenShaking ? [4, -5, 3, -2, 0] : 0,
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.2 },
            x: { duration: 0.28, ease: 'easeOut' },
            y: { duration: 0.28, ease: 'easeOut' },
          }}
          className="fixed inset-0 z-[125] bg-[#040407]/[0.97] flex flex-col items-center justify-center px-3 py-5 overflow-hidden"
        >
          {/* Escalating Darkened Vignette */}
          <div
            aria-hidden="true"
            style={{
              opacity:
                phase === 'tension' || phase === 'seams_burst'
                  ? 0.92
                  : tearMetrics.vignetteOpacity,
              background:
                'radial-gradient(circle at 50% 45%, transparent 22%, rgba(0,0,0,0.96) 82%)',
            }}
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          />

          {/* 60FPS Foil Confetti, Flip Sparkles & Floating Embers Canvas */}
          <PackBurstCanvas ref={burstCanvasRef} />

          {/* Ambient Rarity Spotlight Bloom */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === 'seams_burst' || phase === 'expansion'
                ? { scale: [0.95, 1.75, 1.4], opacity: [0.45, 0.95, 0.65] }
                : phase === 'revealed'
                  ? { scale: 1.25, opacity: 0.5 }
                  : {
                      scale: [0.92, 1.12, 0.92],
                      opacity: [0.25 + tearProgress * 0.4, 0.55 + tearProgress * 0.35, 0.25],
                    }
            }
            transition={{ duration: 0.75, ease: 'easeOut' }}
            style={{
              background: `radial-gradient(circle, ${
                phase === 'sealed' || phase === 'tension'
                  ? 'rgba(220,38,38,0.55)'
                  : rarityFx.glowRgba
              } 0%, rgba(127,29,29,0.22) 48%, transparent 74%)`,
            }}
            className="pointer-events-none absolute w-[460px] h-[460px] rounded-full blur-3xl z-0"
          />

          {/* Volumetric God Rays During Seams Burst & Expansion */}
          {(phase === 'seams_burst' || phase === 'expansion') &&
            !prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.3, rotate: 0 }}
                animate={{
                  opacity:
                    phase === 'seams_burst'
                      ? [0, rarityFx.rayOpacity, 0.78]
                      : [0.8, 0],
                  scale: phase === 'seams_burst' ? [0.45, 1.45] : 1.7,
                  rotate: 68,
                }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
                style={{
                  backgroundImage: `repeating-conic-gradient(from 0deg, ${rarityFx.primaryColor}48 0deg 10deg, transparent 10deg 26deg, rgba(255,255,255,0.3) 26deg 32deg, transparent 32deg 48deg)`,
                  maskImage:
                    'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 45%, transparent 72%)',
                  WebkitMaskImage:
                    'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 45%, transparent 72%)',
                }}
                className="pointer-events-none absolute w-[540px] h-[540px] rounded-full z-10"
              />
            )}

          {/* Hit-Stop Radial Explosion Flash */}
          <AnimatePresence>
            {hitStopFlash && (
              <motion.div
                key="hitstop-impact-flash"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.92, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.34, ease: 'easeOut' }}
                style={{
                  background: `radial-gradient(circle at 50% 44%, rgba(255,255,255,0.96) 0%, ${rarityFx.glowRgba} 42%, transparent 78%)`,
                }}
                className="pointer-events-none absolute inset-0 z-40"
              />
            )}
          </AnimatePresence>

          {/* Top Bar inside Pack Stage */}
          {phase === 'sealed' && (
            <div className="absolute top-4 inset-x-4 z-30 flex items-center justify-between max-w-[440px] mx-auto">
              <button
                type="button"
                onClick={handleCloseStage}
                aria-label="Back to Store"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStageFlipTick((t) => t + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-mono font-bold uppercase tracking-wider text-amber-200 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                {stageBackFacing ? 'View Front' : 'View Back'}
              </button>
            </div>
          )}

          {/* STAGES 1–3: INTERACTIVE 3D BOOSTER PACK STAGE */}
          <AnimatePresence>
            {showPackBoxInStage && (
              <motion.div
                key="pack-3d-stage"
                initial={{ scale: 0.85, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.72, opacity: 0, y: 120 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="relative z-20 flex flex-col items-center justify-center"
              >
                {/* Dual Expanding Shockwave Rings on Expansion */}
                {(phase === 'seams_burst' || phase === 'expansion') &&
                  !prefersReducedMotion && (
                    <>
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.2, opacity: 0.95 }}
                        animate={{ scale: 3.5, opacity: 0 }}
                        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                        style={{ borderColor: '#ffffff' }}
                        className="pointer-events-none absolute top-[24%] w-28 h-28 rounded-full border-2 shadow-[0_0_24px_rgba(255,255,255,0.9)] z-30"
                      />
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.25, opacity: 0.9 }}
                        animate={{ scale: 2.9, opacity: 0 }}
                        transition={{
                          duration: 0.78,
                          delay: 0.08,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{ borderColor: rarityFx.primaryColor }}
                        className="pointer-events-none absolute top-[24%] w-28 h-28 rounded-full border-[3px] z-30"
                      />
                    </>
                  )}

                <BoosterPackBox3D
                  widthClass="w-[208px] sm:w-[232px]"
                  packPhase={phase}
                  tearProgress={tearProgress}
                  rarityColor={
                    phase === 'sealed' || phase === 'tension'
                      ? '#ef4444'
                      : rarityFx.primaryColor
                  }
                  rarityGlow={
                    phase === 'sealed' || phase === 'tension'
                      ? 'rgba(239,68,68,0.85)'
                      : rarityFx.glowRgba
                  }
                  prefersReducedMotion={Boolean(prefersReducedMotion)}
                  interactiveTearStrip
                  externalFlipTrigger={stageFlipTick}
                  onRotationChange={(ry) => {
                    const wrapped = ((ry % 360) + 360) % 360;
                    setStageBackFacing(wrapped > 90 && wrapped < 270);
                  }}
                  onTearProgressChange={(next, cx, cy) => {
                    setTearProgress(next);
                    if (!prefersReducedMotion && stageRef.current && next > 0.08) {
                      const rect = stageRef.current.getBoundingClientRect();
                      burstCanvasRef.current?.spawnSeamSparks(
                        cx - rect.left,
                        cy - rect.top
                      );
                    }
                  }}
                  onTearCommit={() => void commitRipSequence()}
                />

                {/* Stage Status / Tear Progress Charge Bar */}
                <div className="mt-6 w-[250px] flex flex-col items-center gap-2.5">
                  {phase === 'sealed' ? (
                    <>
                      <p className="text-[11px] font-mono text-white/70 text-center">
                        Drag to rotate 3D pack • Swipe across top seal to tear open
                      </p>

                      {/* Charge Progress Bar */}
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden border border-white/15">
                        <div
                          style={{ width: `${tearMetrics.chargePct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-white transition-all duration-75"
                        />
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onPointerDown={handleHoldRipStart}
                        onPointerUp={handleHoldRipEnd}
                        onPointerCancel={stopHoldLoop}
                        onClick={() => void commitRipSequence()}
                        data-testid="stage-rip-seal-button"
                        className="w-full py-3 rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white text-xs font-black uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 shadow-[0_0_26px_rgba(239,68,68,0.65)] cursor-pointer whitespace-nowrap"
                      >
                        <Scissors className="w-4 h-4" aria-hidden="true" />
                        {isHoldingRip
                          ? `Slicing Seal... ${tearMetrics.chargePct}%`
                          : 'Hold or Tap to Rip Seal'}
                      </motion.button>
                    </>
                  ) : (
                    <motion.span
                      key={phase}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      style={{
                        color:
                          phase === 'tension' ? '#fca5a5' : rarityFx.primaryColor,
                      }}
                      className="text-xs font-black uppercase tracking-[0.26em] drop-shadow-[0_0_12px_rgba(255,255,255,0.65)]"
                    >
                      {phase === 'tension'
                        ? 'RUPTURING FOIL SEAL...'
                        : phase === 'seams_burst'
                          ? `${peakRarity.toUpperCase()} SURGE UNLEASHED`
                          : 'CRITICAL BREACH!'}
                    </motion.span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* STAGE 4: STAGGERED FACE-DOWN ERUPTION & 360° TAP/SWIPE TO FLIP REVEAL */}
          {phase === 'revealed' && (
            <div className="relative z-20 w-full max-w-[460px] flex flex-col items-center">
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                className="text-center mb-3"
              >
                <span
                  style={{ color: rarityFx.primaryColor }}
                  className="text-[10px] font-black uppercase tracking-[0.24em] block"
                >
                  STAR STREAM ACQUISITION · {peakRarity.toUpperCase()} PEAK
                </span>
                <h2 className="mt-1 text-xl font-black uppercase tracking-wider text-white">
                  {allRevealed
                    ? `${pulledCards.length} SKILL CARDS REVEALED`
                    : 'TAP OR SWIPE EACH CARD TO REVEAL'}
                </h2>
              </motion.div>

              {/* 3-Card Heroic Fan with Two-Sided 3D Flip + Drag-to-Inspect */}
              <div
                style={{ perspective: '1300px' }}
                className="relative flex items-center justify-center w-full py-2"
              >
                <div className="flex items-center justify-center -space-x-2 sm:space-x-4">
                  {pulledCards.map((card, index) => {
                    const vec = getCardEruptionVectors(index, pulledCards.length);
                    const cardFx = getRarityFXProfile(card.rarity);
                    const isCardRevealed = revealedCardIds.includes(card.id);

                    return (
                      <motion.div
                        key={card.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0, scale: vec.finalScale }
                            : {
                                x: vec.originX,
                                y: vec.originY,
                                scale: 0.22,
                                rotateZ: -10,
                                opacity: 0,
                              }
                        }
                        animate={
                          prefersReducedMotion
                            ? {
                                opacity: 1,
                                scale: vec.finalScale,
                                y: vec.finalY,
                                rotateZ: vec.finalRotate,
                              }
                            : {
                                x: [vec.originX, vec.originX * 0.15, 0],
                                y: [vec.originY, vec.apexY, vec.finalY],
                                scale: [0.22, 1.0, vec.finalScale],
                                rotateZ: [-10, vec.finalRotate * 1.3, vec.finalRotate],
                                opacity: [0, 1, 1],
                              }
                        }
                        transition={{
                          delay: prefersReducedMotion ? 0 : vec.delay,
                          duration: prefersReducedMotion ? 0.2 : 0.68,
                          times: [0, 0.56, 1],
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{ zIndex: index === 1 ? 30 : 20 }}
                        className="relative flex flex-col items-center"
                      >
                        {/* Pulsing Rarity Aura Behind Unrevealed Card */}
                        {!isCardRevealed && (
                          <div
                            aria-hidden="true"
                            style={{
                              background: `radial-gradient(circle, ${cardFx.glowRgba} 0%, transparent 72%)`,
                            }}
                            className="pointer-events-none absolute -inset-4 rounded-full blur-xl opacity-80 animate-pulse"
                          />
                        )}

                        <SkillCard3D
                          skill={card}
                          isRevealed={isCardRevealed}
                          showControls={false}
                          onRevealCard={(rect) => handleRevealSingleCard(card, rect)}
                        />

                        {/* Under-Card Action Badge: Reveal vs Rarity + Inspect */}
                        <div className="mt-2.5 flex flex-col items-center gap-1">
                          {isCardRevealed ? (
                            <>
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${cardFx.badgeClassName}`}
                              >
                                {card.rarity ?? 'Rare'}
                              </span>
                              {onInspectCard && (
                                <button
                                  type="button"
                                  onClick={() => onInspectCard(card)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 text-[9px] font-bold uppercase tracking-wider text-white/90 cursor-pointer"
                                >
                                  <Eye className="w-2.5 h-2.5" aria-hidden="true" />
                                  Inspect
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRevealSingleCard(card)}
                              style={{ borderColor: `${cardFx.primaryColor}80` }}
                              className="px-2.5 py-0.5 rounded-full bg-black/80 border text-[9px] font-mono font-bold uppercase tracking-wider text-white hover:bg-white/15 cursor-pointer"
                            >
                              Flip Card
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: prefersReducedMotion ? 0 : 0.44, duration: 0.28 }}
                className="mt-4 w-full flex flex-col items-center"
              >
                <p className="text-[11px] text-white/65 text-center">
                  {allRevealed
                    ? 'Drag any card 360° to inspect front & back seals, or tap Inspect.'
                    : 'Each pulled relic rests face-down—tap or swipe a card to unleash it.'}
                </p>

                <div className="mt-4 w-full max-w-[340px] flex items-center gap-2.5">
                  {!allRevealed ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={handleRevealAllCards}
                      className="flex-1 py-3 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-black text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5 shadow-[0_0_22px_rgba(251,191,36,0.45)] cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      Reveal All
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={openPackStage}
                      className="flex-1 py-3 rounded-full bg-white/10 border border-white/25 text-xs font-black uppercase tracking-[0.14em] text-white inline-flex items-center justify-center gap-1.5 hover:bg-white/20 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Rip Another
                    </motion.button>
                  )}

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      if (!allRevealed) {
                        handleRevealAllCards();
                      } else {
                        handleCloseStage();
                      }
                    }}
                    className="flex-1 py-3 rounded-full bg-white text-black text-xs font-black uppercase tracking-[0.16em] hover:bg-zinc-200 cursor-pointer whitespace-nowrap"
                  >
                    {allRevealed ? 'Collect Cards' : 'Skip & Collect'}
                  </motion.button>
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Market Inline Dokkaebi Bags Showcase with True 360° 3D Foil Pack */}
      <section
        aria-label="Dokkaebi Bags"
        className="rounded-3xl bg-slate-950/65 backdrop-blur-xl border border-white/10 border-t border-t-white/20 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.85)] relative overflow-hidden"
      >
        <div className="flex flex-col items-center text-center">
          <span className="text-[10px] font-black uppercase tracking-[0.22em] text-red-400">
            DOKKAEBI BAGS
          </span>
          <h2 className="mt-0.5 text-base font-black tracking-tight text-white">
            Abyssal Foil Skill Pack
          </h2>
          <p className="mt-1 text-[11px] text-white/65 max-w-[280px] leading-snug">
            Drag to rotate 3D pack • Swipe across top seal to tear open.
          </p>

          {/* Interactive 3D Floating Foil Pack Showcase */}
          <div className="relative mt-5 mb-3 flex items-center justify-center">
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: [0.92, 1.14, 0.92],
                      opacity: [0.35, 0.72, 0.35],
                    }
              }
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute w-40 h-52 rounded-full bg-red-600/45 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 w-32 h-5 rounded-full bg-black/90 blur-md"
            />

            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <BoosterPackBox3D
                widthClass="w-[144px] sm:w-[156px]"
                packPhase="idle"
                tearProgress={0}
                rarityColor="#ef4444"
                rarityGlow="rgba(239,68,68,0.65)"
                prefersReducedMotion={Boolean(prefersReducedMotion)}
                compact
                externalFlipTrigger={shelfFlipTick}
                onRotationChange={(ry) => {
                  const wrapped = ((ry % 360) + 360) % 360;
                  setShelfBackFacing(wrapped > 90 && wrapped < 270);
                }}
              />
            </motion.div>
          </div>

          <button
            type="button"
            onClick={() => setShelfFlipTick((t) => t + 1)}
            className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold uppercase tracking-wider text-white/80 cursor-pointer"
          >
            <RotateCw className="w-3 h-3 text-red-300" aria-hidden="true" />
            {shelfBackFacing ? 'Show Front Cover' : 'Inspect Back Stamp'}
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 pt-3 border-t border-white/15">
          <div className="flex items-center gap-1.5 text-xs font-black italic text-emerald-300 tabular-nums">
            <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            Free · 0 Coins
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={openPackStage}
            className="px-4 py-2.5 rounded-full bg-white text-black text-xs font-black uppercase tracking-[0.16em] inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(255,255,255,0.35)] hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Rip Pack
          </motion.button>
        </div>
      </section>

      {typeof document !== 'undefined'
        ? createPortal(ceremonyOverlay, document.body)
        : null}
    </>
  );
};
