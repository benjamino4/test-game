import React, { useRef } from 'react';
import {
  motion,
  PanInfo,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { Shield, Sparkles, Sword } from 'lucide-react';
import { SkillCardData, SkillType } from '../types';

const COLORFUL_FRAME_URL =
  '/assets/aistudio/A_blank_premium_trading_card_template_vibrant_colorful_fanta_aa7aa6ba.jpg';

interface VibrantSkillTheme {
  artGradient: string;
  artInnerGlow: string;
  costBadgeBg: string;
  shadowTint: string;
  Icon: typeof Sword;
}

const SKILL_THEMES: Record<SkillType, VibrantSkillTheme> = {
  attack: {
    artGradient:
      'linear-gradient(145deg, #ff512f 0%, #ef4444 48%, #991b1b 100%)',
    artInnerGlow: 'inset 0 0 22px rgba(254, 202, 202, 0.45)',
    costBadgeBg:
      'bg-gradient-to-b from-amber-300 via-red-500 to-red-800 border-amber-200 text-white shadow-[0_4px_12px_rgba(239,68,68,0.85)]',
    shadowTint: 'rgba(239, 68, 68, 0.42)',
    Icon: Sword,
  },
  guard: {
    artGradient:
      'linear-gradient(145deg, #38bdf8 0%, #2563eb 52%, #1e3a8a 100%)',
    artInnerGlow: 'inset 0 0 22px rgba(186, 230, 253, 0.48)',
    costBadgeBg:
      'bg-gradient-to-b from-sky-300 via-blue-500 to-blue-900 border-amber-200 text-white shadow-[0_4px_12px_rgba(59,130,246,0.85)]',
    shadowTint: 'rgba(59, 130, 246, 0.42)',
    Icon: Shield,
  },
  utility: {
    artGradient:
      'linear-gradient(145deg, #34d399 0%, #10b981 48%, #065f46 100%)',
    artInnerGlow: 'inset 0 0 22px rgba(167, 243, 208, 0.48)',
    costBadgeBg:
      'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-900 border-amber-200 text-white shadow-[0_4px_12px_rgba(16,185,129,0.85)]',
    shadowTint: 'rgba(16, 185, 129, 0.42)',
    Icon: Sparkles,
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
  const theme = SKILL_THEMES[skill.type];
  const Icon = theme.Icon;
  const hasCost = typeof skill.cost === 'number';
  const isShowcase = interactiveMode === 'showcase';
  const canDrag = !isShowcase && !disabled;
  const renderReflection = showReflection ?? isShowcase;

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
  const dynamicCardShadow = useMotionTemplate`inset 0 0 10px rgba(255, 255, 255, 0.32), inset 0 0 20px rgba(0, 0, 0, 0.55), ${shadowOffsetX}px ${shadowOffsetY}px 30px rgba(0, 0, 0, 0.78), 0 10px 24px ${theme.shadowTint}`;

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

  const renderCardContent = (withInteractiveOverlay: boolean) => (
    <div
      className="relative w-full h-full rounded-xl overflow-hidden"
      style={{
        backgroundImage: `url("${COLORFUL_FRAME_URL}")`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* 1. Art Box: Vibrant Gradient + Centered White Icon inside Top Cutout */}
      <div
        style={{
          background: theme.artGradient,
          boxShadow: theme.artInnerGlow,
        }}
        className="absolute top-[12%] left-[10%] w-[80%] h-[45%] rounded-md flex items-center justify-center overflow-hidden z-10 pointer-events-none"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/25"
        />
        <Icon
          className="relative w-12 h-12 text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </div>

      {/* 2. Title: Contrasting Gold Text in Top Banner */}
      <div className="absolute top-[2%] left-0 w-full px-3 text-center z-20 pointer-events-none">
        <span className="block font-bold text-[10px] tracking-[0.04em] text-amber-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)] leading-tight truncate">
          {skill.name}
        </span>
      </div>

      {/* 3. Description: Dark Espresso Ink inside Bottom Parchment Box */}
      <div className="absolute bottom-[8%] left-[10%] w-[80%] h-[27%] flex items-center justify-center px-1.5 z-20 pointer-events-none">
        <p className="w-full text-center text-sm font-bold leading-[1.15] text-[#2c1a0e] line-clamp-3">
          {skill.effect}
        </p>
      </div>

      {/* 4. Holographic Rainbow Foil Sheen sweeping with X/Y Tilt */}
      {withInteractiveOverlay && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30"
          style={{
            backgroundImage:
              'linear-gradient(115deg, transparent 15%, rgba(255, 0, 255, 0.42) 28%, rgba(0, 255, 255, 0.44) 40%, rgba(255, 235, 59, 0.35) 50%, transparent 64%)',
            backgroundSize: '260% 260%',
            backgroundPosition: rainbowBackgroundPosition,
            mixBlendMode: 'color-dodge',
          }}
        />
      )}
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
      className={`relative w-32 h-44 aspect-[5/7] shrink-0 select-none focus-visible:outline-none ${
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
          border: '1px solid rgba(255, 255, 255, 0.22)',
          boxShadow: dynamicCardShadow,
        }}
        className="relative w-full h-full rounded-xl overflow-visible will-change-transform"
      >
        {renderCardContent(true)}

        {/* Mana Cost Jewel Badge */}
        {hasCost && (
          <div
            className={`absolute -top-1.5 -right-1.5 z-40 w-6 h-6 rounded-full border-2 flex items-center justify-center font-crest text-xs font-extrabold tabular-nums leading-none ${theme.costBadgeBg}`}
          >
            {skill.cost}
          </div>
        )}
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
