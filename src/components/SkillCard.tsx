import React, { useRef, useState } from 'react';
import {
  motion,
  PanInfo,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { Flame, Shield, Zap } from 'lucide-react';
import { SkillCardData, SkillType } from '../types';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';

interface TcgCardTheme {
  cardStockBg: string;
  artFallbackBg: string;
  artFrameBg: string;
  specStripBg: string;
  orbBg: string;
  stageTagBg: string;
  shadowTint: string;
  OrbIcon: typeof Flame;
}

const TCG_THEMES: Record<SkillType, TcgCardTheme> = {
  attack: {
    cardStockBg:
      'linear-gradient(165deg, #fee2e2 0%, #fca5a5 32%, #f87171 68%, #fecaca 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #dc2626 0%, #991b1b 60%, #450a0a 100%)',
    artFrameBg:
      'linear-gradient(135deg, #fef08a 0%, #ca8a04 42%, #fde047 68%, #a16207 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(254,240,138,0.85) 0%, rgba(253,224,71,0.95) 50%, rgba(234,179,8,0.85) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #fde047 0%, #ef4444 52%, #7f1d1d 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(239, 68, 68, 0.45)',
    OrbIcon: Flame,
  },
  guard: {
    cardStockBg:
      'linear-gradient(165deg, #e0f2fe 0%, #93c5fd 35%, #60a5fa 70%, #bae6fd 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #2563eb 0%, #1e3a8a 60%, #0f172a 100%)',
    artFrameBg:
      'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 42%, #f8fafc 68%, #64748b 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(226,232,240,0.9) 0%, rgba(248,250,252,0.95) 50%, rgba(148,163,184,0.9) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #bae6fd 0%, #2563eb 52%, #1e3a8a 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(59, 130, 246, 0.45)',
    OrbIcon: Shield,
  },
  utility: {
    cardStockBg:
      'linear-gradient(165deg, #d1fae5 0%, #6ee7b7 35%, #34d399 70%, #a7f3d0 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #059669 0%, #065f46 60%, #022c22 100%)',
    artFrameBg:
      'linear-gradient(135deg, #fef08a 0%, #ca8a04 42%, #fde047 68%, #a16207 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(254,240,138,0.85) 0%, rgba(253,224,71,0.95) 50%, rgba(234,179,8,0.85) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #fef08a 0%, #10b981 52%, #064e3b 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(16, 185, 129, 0.45)',
    OrbIcon: Zap,
  },
};

interface SkillCardProps {
  skill: SkillCardData;
  isPopped?: boolean;
  interactiveMode?: 'arena' | 'showcase';
  disabled?: boolean;
  showReflection?: boolean;
  onCardClick?: () => void;
  onPop?: () => void;
  onUnpop?: () => void;
  onDragStartCard?: () => void;
  onDragMoveCard?: (point: { x: number; y: number }) => void;
  onDragEndCard?: (point: { x: number; y: number }) => void;
  fanAngle?: number;
  fanOffsetY?: number;
  zIndex?: number;
}

export const SkillCard: React.FC<SkillCardProps> = ({
  skill,
  isPopped = false,
  interactiveMode = 'arena',
  disabled = false,
  showReflection,
  onCardClick,
  onPop,
  onUnpop,
  onDragStartCard,
  onDragMoveCard,
  onDragEndCard,
  fanAngle = 0,
  fanOffsetY = 0,
  zIndex = 10,
}) => {
  const tiltRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const theme = TCG_THEMES[skill.type];
  const OrbIcon = theme.OrbIcon;
  const meta = getTcgSkillMetadata(skill);
  const hasCost = typeof skill.cost === 'number';
  const isShowcase = interactiveMode === 'showcase';
  const canDrag = !isShowcase && !disabled;
  const renderReflection = showReflection ?? isShowcase;
  const isMythic = skill.rarity === 'Mythic';
  const isHoloRarity = skill.rarity === 'Epic' || skill.rarity === 'Mythic';

  // Framer Motion 3D Tilt & Rainbow Holographic Foil Values
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springConfig = { stiffness: 300, damping: 20 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [18, -18]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);

  // Rainbow Holographic Sheen Background Position linked to tilt X & Y
  const rainbowBackgroundPosition = useTransform(
    [smoothX, smoothY],
    ([latestX, latestY]: number[]) => {
      const bgX = 50 + latestX * 110;
      const bgY = 50 + latestY * 110;
      return `${bgX}% ${bgY}%`;
    }
  );

  // Dynamic Drop Shadow moving opposite the tilt to simulate overhead lighting
  const shadowOffsetX = useTransform(smoothX, [-0.5, 0.5], [16, -16]);
  const shadowOffsetY = useTransform(smoothY, [-0.5, 0.5], [26, 8]);
  const dynamicCardShadow = useMotionTemplate`inset 0 1px 0 rgba(255, 255, 255, 0.65), inset 0 -1px 0 rgba(0, 0, 0, 0.45), ${shadowOffsetX}px ${shadowOffsetY}px 28px rgba(0, 0, 0, 0.8), 0 8px 22px ${theme.shadowTint}`;

  const updateTilt = (clientX: number, clientY: number) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(
      -0.5,
      Math.min(0.5, (clientX - rect.left) / rect.width - 0.5)
    );
    const ny = Math.max(
      -0.5,
      Math.min(0.5, (clientY - rect.top) / rect.height - 0.5)
    );
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const resetTilt = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleDrag = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const viewportX = info.point.x - window.scrollX;
    const viewportY = info.point.y - window.scrollY;
    updateTilt(viewportX, viewportY);
    onDragMoveCard?.({ x: viewportX, y: viewportY });
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    resetTilt();
    onDragEndCard?.({
      x: info.point.x - window.scrollX,
      y: info.point.y - window.scrollY,
    });
  };

  // Classic Pokémon / TCG Golden Outer Border (or Prismatic Gold-Holo for Mythic)
  const outerBorderGradient = isMythic
    ? 'linear-gradient(135deg, #fde047 0%, #f59e0b 25%, #fef08a 48%, #f43f5e 72%, #eab308 100%)'
    : 'linear-gradient(135deg, #facc15 0%, #eab308 35%, #fef08a 52%, #ca8a04 75%, #facc15 100%)';

  const isLongName = skill.name.length > 14;

  const renderCardContent = (withInteractiveOverlay: boolean) => (
    <div
      style={{ background: outerBorderGradient }}
      className="relative w-full h-full rounded-[11px] p-[4px] overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)]"
    >
      {/* Inner Elemental Card Stock Surface */}
      <div
        style={{ background: theme.cardStockBg }}
        className="relative w-full h-full rounded-[7.5px] border border-zinc-950/45 flex flex-col justify-between overflow-hidden"
      >
        {/* Subtle Diagonal Card-Stock Micro-Texture */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 2px, transparent 2px, transparent 6px)',
          }}
          className="pointer-events-none absolute inset-0 z-0"
        />

        {/* 1. TCG HEADER: Stage Plate + Name + Cost & Elemental Orb */}
        <div className="relative z-10 flex items-center justify-between gap-[2px] px-1 pt-[3px] pb-[2px] pointer-events-none">
          <div className="flex items-center gap-[3px] min-w-0">
            <span
              style={{ background: theme.stageTagBg }}
              className="shrink-0 px-[2.5px] py-[1px] rounded-[2px] border border-zinc-800/60 text-[4.5px] font-black tracking-tight text-zinc-950 leading-none shadow-xs"
            >
              {meta.stageTag}
            </span>
            <span
              className={`font-extrabold tracking-[-0.025em] text-zinc-950 leading-none truncate ${
                isLongName ? 'text-[6.75px]' : 'text-[7.5px]'
              }`}
            >
              {skill.name}
            </span>
          </div>

          <div className="shrink-0 flex items-center gap-[2px]">
            {hasCost && (
              <span className="font-crest text-[9.5px] font-extrabold tabular-nums text-zinc-950 leading-none">
                {skill.cost}
              </span>
            )}
            <span
              style={{ background: theme.orbBg }}
              className="w-3 h-3 rounded-full border border-zinc-950/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] flex items-center justify-center shrink-0"
            >
              <OrbIcon
                className="w-[7px] h-[7px] text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </span>
          </div>
        </div>

        {/* 2. GOLD-BEVELED 4:3 ILLUSTRATION WINDOW */}
        <div
          style={{ background: theme.artFrameBg }}
          className="relative z-10 mx-1 p-[2px] rounded-[4px] shadow-[0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.7)] pointer-events-none"
        >
          <div
            style={{ background: theme.artFallbackBg }}
            className="relative w-full aspect-[4/3] rounded-[2px] overflow-hidden border border-zinc-950/75"
          >
            {!imgFailed ? (
              <img
                src={meta.artworkUrl}
                alt={skill.name}
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center select-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <OrbIcon className="w-8 h-8 text-white/90" aria-hidden="true" />
              </div>
            )}

            {/* Subtle Gloss Vignette & Holo Artwork Glaze */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/15"
            />
            {withInteractiveOverlay && isHoloRarity && (
              <motion.div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(120deg, transparent 15%, rgba(255, 255, 255, 0.45) 30%, rgba(56, 189, 248, 0.35) 42%, rgba(250, 204, 21, 0.35) 54%, transparent 68%)',
                  backgroundSize: '240% 240%',
                  backgroundPosition: rainbowBackgroundPosition,
                  mixBlendMode: 'overlay',
                }}
              />
            )}
          </div>
        </div>

        {/* 3. CLASSIC POKÉMON TCG METALLIC SPEC RIBBON */}
        <div
          style={{ background: theme.specStripBg }}
          className="relative z-10 mx-1.5 mt-[2px] px-1 py-[1px] rounded-[2px] border border-zinc-900/25 shadow-xs pointer-events-none"
        >
          <p className="text-[5px] font-bold uppercase tracking-[0.02em] text-zinc-900 text-center leading-none truncate">
            NO. {meta.collectorNumber} · {meta.typeLabel} · {meta.rarityLabel}
          </p>
        </div>

        {/* 4. MOVE / ATTACK RULES SECTION */}
        <div className="relative z-10 flex-1 mx-1 my-[3px] px-1.5 py-[3px] rounded-[4px] bg-white/55 border border-zinc-950/15 flex flex-col justify-center gap-[2px] pointer-events-none">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-[2px] min-w-0">
              <div className="flex items-center gap-[1.5px] shrink-0">
                {Array.from({ length: meta.energyOrbCount }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{ background: theme.orbBg }}
                    className="w-[9px] h-[9px] rounded-full border border-zinc-950/60 flex items-center justify-center"
                  >
                    <OrbIcon
                      className="w-[5.5px] h-[5.5px] text-white"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  </span>
                ))}
              </div>
              <span className="text-[7.5px] font-black tracking-tight text-zinc-950 leading-none truncate ml-[2px]">
                {meta.moveLabel}
              </span>
            </div>
            <span className="font-crest text-[9.5px] font-black tabular-nums text-zinc-950 leading-none shrink-0">
              {meta.impactStat}
            </span>
          </div>
          <div className="h-[1px] w-full bg-zinc-950/15" />
          <p className="text-[7px] font-bold leading-[1.15] text-zinc-900 line-clamp-2 text-left">
            {skill.effect}
          </p>
        </div>

        {/* 5. COLLECTOR FOOTER STRIP */}
        <div className="relative z-10 px-1.5 pb-[3px] pt-[1px] border-t border-zinc-950/20 flex items-center justify-between text-[5px] font-extrabold uppercase tracking-[0.03em] text-zinc-900/85 tabular-nums pointer-events-none">
          <span>THE TIDE · {meta.collectorNumber}</span>
          <span>
            {meta.raritySymbol} {meta.rarityLabel}
          </span>
        </div>

        {/* 6. FULL-CARD HOLOGRAPHIC RAINBOW FOIL SHEEN */}
        {withInteractiveOverlay && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{
              backgroundImage: isHoloRarity
                ? 'linear-gradient(115deg, transparent 15%, rgba(255, 0, 255, 0.34) 28%, rgba(0, 255, 255, 0.36) 40%, rgba(255, 235, 59, 0.32) 50%, transparent 64%)'
                : 'linear-gradient(115deg, transparent 22%, rgba(255, 255, 255, 0.38) 34%, rgba(255, 255, 255, 0.14) 45%, transparent 56%)',
              backgroundSize: '260% 260%',
              backgroundPosition: rainbowBackgroundPosition,
              mixBlendMode: 'color-dodge',
            }}
          />
        )}
      </div>
    </div>
  );

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-pressed={isPopped}
      aria-label={`${skill.name}${hasCost ? `, Cost ${skill.cost}` : ''}: ${skill.effect}`}
      drag={canDrag}
      dragSnapToOrigin={canDrag}
      dragElastic={0.18}
      onDragStart={() => {
        if (!canDrag) return;
        onPop?.();
        onDragStartCard?.();
      }}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onClick={() => {
        if (onCardClick) {
          onCardClick();
        } else if (!isShowcase) {
          onPop?.();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (onCardClick) {
            onCardClick();
          } else if (!isShowcase) {
            onPop?.();
          }
        }
      }}
      onMouseEnter={isShowcase ? undefined : onPop}
      onMouseMove={(e) => updateTilt(e.clientX, e.clientY)}
      onMouseLeave={() => {
        resetTilt();
        if (!isShowcase) onUnpop?.();
      }}
      onTouchStart={(e) => {
        if (!isShowcase) onPop?.();
        if (e.touches[0]) {
          updateTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchMove={(e) => {
        if (e.touches[0]) {
          updateTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={resetTilt}
      onTouchCancel={resetTilt}
      initial={false}
      animate={
        isShowcase
          ? { rotate: 0, y: 0, scale: 1 }
          : {
              rotate: isPopped ? 0 : fanAngle,
              y: isPopped ? -38 : fanOffsetY,
              scale: isPopped ? 1.1 : 1,
            }
      }
      whileHover={
        isShowcase
          ? { scale: 1.05, y: -5 }
          : {
              rotate: 0,
              y: -38,
              scale: 1.1,
            }
      }
      whileDrag={
        canDrag
          ? {
              rotate: 0,
              scale: 1.1,
            }
          : undefined
      }
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{
        zIndex: isPopped ? 80 : zIndex,
        transformOrigin: isShowcase ? 'center center' : 'bottom center',
        perspective: '1000px',
      }}
      className={`relative w-32 h-44 aspect-[5/7] shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-[11px] ${
        isShowcase
          ? 'cursor-pointer'
          : canDrag
            ? 'cursor-grab active:cursor-grabbing touch-none'
            : 'cursor-default opacity-85'
      }`}
    >
      {/* 3D Tilt Wrapper with Edge Bevel & Tilt-Reactive Dynamic Drop Shadow */}
      <motion.div
        ref={tiltRef}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          boxShadow: dynamicCardShadow,
        }}
        className="relative w-full h-full rounded-[11px] overflow-visible will-change-transform"
      >
        {renderCardContent(true)}
      </motion.div>

      {/* Blurred Glossy Table Reflection (Showcase / Deck View) */}
      {renderReflection && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-[calc(100%+4px)] h-9 overflow-hidden opacity-20 blur-[2px]"
          style={{
            transform: 'scaleY(-1)',
            maskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 15%, rgba(0, 0, 0, 0.9) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 15%, rgba(0, 0, 0, 0.9) 100%)',
          }}
        >
          <div className="w-32 h-44">{renderCardContent(false)}</div>
        </div>
      )}
    </motion.div>
  );
};
