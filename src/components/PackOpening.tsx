import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { Coins, RotateCcw, Sparkles } from 'lucide-react';
import { SkillCard } from './SkillCard';
import { SkillCardData } from '../types';

const CARD_PACK_IMAGE_URL =
  '/assets/aistudio/A_realistic_sealed_trading_card_pack_made_of_premium_foil_an_10a2c7d9.jpg';

// Tightly traces the physical foil pouch silhouette (crimped top/bottom seals + slightly tapered collar)
const FOIL_PACK_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%, 0% 15%, 2.8% 7.5%, 1% 4%)';

const TOP_HALF_PACK_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 50%, 0% 50%, 0% 15%, 2.8% 7.5%, 1% 4%)';

const BOTTOM_HALF_PACK_CLIP =
  'polygon(0% 50%, 100% 50%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%)';

// Crops out the dark studio margin & table reflection inside the 832x1248 photo so the foil pouch fills 100% of the clipped shape
const PACK_IMAGE_CROP_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: '146%',
  height: '146%',
  maxWidth: 'none',
  left: '-22.6%',
  top: '-21.8%',
  objectFit: 'cover',
};

type PackPhase = 'idle' | 'shaking' | 'tearing' | 'revealed';

interface PackOpeningProps {
  onRipPack: () => Promise<SkillCardData[]> | SkillCardData[];
  onInspectCard?: (card: SkillCardData) => void;
}

export const PackOpening: React.FC<PackOpeningProps> = ({
  onRipPack,
  onInspectCard,
}) => {
  const [phase, setPhase] = useState<PackPhase>('idle');
  const [pulledCards, setPulledCards] = useState<SkillCardData[]>([]);
  const timersRef = useRef<number[]>([]);
  const packRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const isOpening = phase !== 'idle';

  // Framer Motion 3D Tilt & Holographic Glare
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springConfig = { stiffness: 300, damping: 20 };
  const smoothX = useSpring(x, springConfig);
  const smoothY = useSpring(y, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [18, -18]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);

  const glareBackgroundPosition = useTransform(
    [smoothX, smoothY],
    ([latestX, latestY]: number[]) => {
      const bgX = 50 + latestX * 100;
      const bgY = 50 + latestY * 100;
      return `${bgX}% ${bgY}%`;
    }
  );

  const updatePointerTilt = (clientX: number, clientY: number) => {
    const el = packRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = Math.max(
      -0.5,
      Math.min(0.5, (clientX - rect.left) / rect.width - 0.5)
    );
    const relY = Math.max(
      -0.5,
      Math.min(0.5, (clientY - rect.top) / rect.height - 0.5)
    );
    x.set(relX);
    y.set(relY);
  };

  const resetPointerTilt = () => {
    x.set(0);
    y.set(0);
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleRipPack = async () => {
    if (phase === 'shaking' || phase === 'tearing') return;

    clearTimers();
    setPhase('shaking');

    try {
      const cardsPromise = Promise.resolve(onRipPack());
      const minChargePromise = new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, 580);
        timersRef.current.push(id);
      });

      const [cards] = await Promise.all([cardsPromise, minChargePromise]);
      setPulledCards(cards);
      setPhase('tearing');

      const revealTimer = window.setTimeout(() => {
        setPhase('revealed');
      }, 480);

      timersRef.current.push(revealTimer);
    } catch {
      clearTimers();
      setPhase('idle');
    }
  };

  const handleReset = () => {
    clearTimers();
    setPhase('idle');
    setPulledCards([]);
  };

  return (
    <>
      {/* Market Inline Dokkaebi Bags Showcase with Cropped 3D Foil Pack */}
      <section
        aria-label="Dokkaebi Bags"
        className="rounded-3xl bg-black/80 border border-white/20 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.9)] relative overflow-hidden"
      >
        <div className="flex flex-col items-center text-center">
          <span className="text-[10px] font-black uppercase tracking-[0.22em] text-red-400">
            DOKKAEBI BAGS
          </span>
          <h2 className="mt-0.5 text-base font-black tracking-tight text-white">
            Abyssal Foil Skill Pack
          </h2>
          <p className="mt-1 text-[11px] text-white/65 max-w-[260px] leading-snug">
            Hover or drag across the sealed pack to tilt its foil sheen, or tap to rip open 3 Skill Cards.
          </p>

          {/* Interactive 3D Floating Foil Pack */}
          <div className="relative mt-5 mb-4 flex items-center justify-center">
            {/* Pulsing Red Magical Aura + Table Shadow */}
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
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute w-40 h-52 rounded-full bg-red-600/45 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 w-32 h-5 rounded-full bg-black/90 blur-md"
            />

            {/* Continuous Floating Animation (y: [0, -10, 0]) */}
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -10, 0] }}
              transition={{
                duration: 3.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              {/* Parent Container with perspective: 1000px */}
              <div
                ref={packRef}
                role="button"
                tabIndex={0}
                aria-label="Rip open Abyssal Foil Skill Pack"
                onClick={handleRipPack}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRipPack();
                  }
                }}
                onMouseMove={(e) => updatePointerTilt(e.clientX, e.clientY)}
                onMouseLeave={resetPointerTilt}
                onTouchMove={(e) => {
                  if (e.touches[0]) {
                    updatePointerTilt(e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchEnd={resetPointerTilt}
                onTouchCancel={resetPointerTilt}
                style={{ perspective: '1000px' }}
                className="relative w-[138px] sm:w-[150px] aspect-[2/3] cursor-pointer select-none touch-manipulation focus-visible:outline-none"
              >
                {/* 3D Tilted Foil Pack Wrapper */}
                <motion.div
                  style={{
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                  }}
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="relative w-full h-full will-change-transform"
                >
                  {/* Drop Shadow Wrapper (kept inside preserve-3d so parent perspective is never flattened) */}
                  <div
                    className="relative w-full h-full"
                    style={{
                      filter:
                        'drop-shadow(0 26px 28px rgba(0, 0, 0, 0.96)) drop-shadow(0 6px 20px rgba(220, 38, 38, 0.44))',
                    }}
                  >
                    {/* Clipped Physical Foil Pack Silhouette */}
                    <div
                      style={{ clipPath: FOIL_PACK_CLIP }}
                      className="relative w-full h-full overflow-hidden bg-zinc-950"
                    >
                      <img
                        src={CARD_PACK_IMAGE_URL}
                        alt="Sealed Abyssal Foil Card Pack"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        style={PACK_IMAGE_CROP_STYLE}
                        className="select-none pointer-events-none"
                      />

                      {/* Subtle Top & Bottom Foil Crimp Highlight */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[5%] bg-gradient-to-b from-white/15 to-transparent"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[4%] bg-gradient-to-t from-white/12 to-transparent"
                      />

                      {/* Holographic Glare Overlay (moves backgroundPosition with x & y tilt) */}
                      <motion.div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20"
                        style={{
                          backgroundImage:
                            'linear-gradient(105deg, transparent 20%, rgba(255, 255, 255, 0.6) 25%, rgba(255, 255, 255, 0.22) 28%, transparent 35%)',
                          backgroundSize: '250% 250%',
                          backgroundPosition: glareBackgroundPosition,
                          mixBlendMode: 'overlay',
                        }}
                      />
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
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
            onClick={handleRipPack}
            className="px-4 py-2.5 rounded-full bg-white text-black text-xs font-black uppercase tracking-[0.16em] inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(255,255,255,0.35)] hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Rip Pack
          </motion.button>
        </div>
      </section>

      {/* Full-Screen Pack Tearing & Spring Reveal Ceremony */}
      <AnimatePresence>
        {isOpening && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[125] bg-black/94 backdrop-blur-2xl flex flex-col items-center justify-center px-4 py-6 overflow-hidden"
          >
            {/* SHAKING & TEARING PHASES */}
            {(phase === 'shaking' || phase === 'tearing') && (
              <div className="relative flex flex-col items-center justify-center">
                {/* Pulsing Crimson Aura */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    phase === 'tearing'
                      ? { scale: [1.1, 2.3], opacity: [0.95, 0] }
                      : {
                          scale: [0.95, 1.32, 1.12, 1.4],
                          opacity: [0.45, 0.85, 0.55, 0.95],
                        }
                  }
                  transition={{
                    duration: phase === 'tearing' ? 0.44 : 0.58,
                    ease: 'easeOut',
                  }}
                  className="pointer-events-none absolute w-72 h-72 rounded-full bg-gradient-to-tr from-red-700/60 via-red-500/45 to-white/25 blur-3xl"
                />

                {/* Center Horizontal Red/White Tear Flash */}
                {phase === 'tearing' && (
                  <>
                    <motion.div
                      aria-hidden="true"
                      initial={{ opacity: 0, scaleX: 0.25, scaleY: 0.6 }}
                      animate={{
                        opacity: [0, 1, 0],
                        scaleX: [0.4, 2.2, 2.6],
                        scaleY: [0.6, 2.4, 0.3],
                      }}
                      transition={{ duration: 0.44, ease: 'easeOut' }}
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-72 h-3 rounded-full bg-gradient-to-r from-red-500 via-white to-red-500 shadow-[0_0_45px_rgba(255,255,255,1),0_0_85px_rgba(239,68,68,0.95)] z-40"
                    />
                    <motion.div
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.4 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.5, 1.9, 2.4] }}
                      transition={{ duration: 0.44, ease: 'easeOut' }}
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(239,68,68,0.75) 45%, transparent 75%)',
                      }}
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-56 h-24 rounded-full blur-xl z-30"
                    />
                  </>
                )}

                {/* Cropped Foil Pack Charging -> Splitting into Top & Bottom Halves */}
                <div
                  className="relative w-[184px] sm:w-[206px] aspect-[2/3]"
                  style={{
                    filter:
                      'drop-shadow(0 24px 34px rgba(0, 0, 0, 0.96)) drop-shadow(0 0 26px rgba(220, 38, 38, 0.55))',
                  }}
                >
                  <AnimatePresence>
                    {phase === 'shaking' && (
                      <motion.div
                        key="pack-intact"
                        animate={
                          prefersReducedMotion
                            ? { scale: [1, 1.04, 1] }
                            : {
                                x: [-7, 8, -11, 11, -8, 8, -4, 4, 0],
                                y: [2, -3, 3, -3, 2, -2, 0],
                                rotate: [-3.5, 4.5, -5.5, 5.5, -3.5, 3.5, 0],
                                scale: [1, 1.05, 1.02, 1.08, 1.04, 1.1],
                              }
                        }
                        transition={{ duration: 0.58, ease: 'easeInOut' }}
                        style={{ clipPath: FOIL_PACK_CLIP }}
                        className="relative w-full h-full overflow-hidden bg-zinc-950"
                      >
                        <img
                          src={CARD_PACK_IMAGE_URL}
                          alt="Opening Abyssal Foil Card Pack"
                          referrerPolicy="no-referrer"
                          style={PACK_IMAGE_CROP_STYLE}
                        />
                      </motion.div>
                    )}

                    {phase === 'tearing' && (
                      <>
                        {/* Top Half Flying Up & Fading Out */}
                        <motion.div
                          key="pack-top-half"
                          initial={{ y: 0, rotate: 0, opacity: 1, scale: 1.08 }}
                          animate={{ y: -150, rotate: -8, opacity: 0, scale: 1.12 }}
                          transition={{
                            duration: 0.46,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ clipPath: TOP_HALF_PACK_CLIP }}
                          className="absolute inset-0 overflow-hidden bg-zinc-950"
                        >
                          <img
                            src={CARD_PACK_IMAGE_URL}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            style={PACK_IMAGE_CROP_STYLE}
                          />
                        </motion.div>

                        {/* Bottom Half Flying Down & Fading Out */}
                        <motion.div
                          key="pack-bottom-half"
                          initial={{ y: 0, rotate: 0, opacity: 1, scale: 1.08 }}
                          animate={{ y: 150, rotate: 7, opacity: 0, scale: 1.12 }}
                          transition={{
                            duration: 0.46,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ clipPath: BOTTOM_HALF_PACK_CLIP }}
                          className="absolute inset-0 overflow-hidden bg-zinc-950"
                        >
                          <img
                            src={CARD_PACK_IMAGE_URL}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            style={PACK_IMAGE_CROP_STYLE}
                          />
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>

                <span className="mt-5 text-[11px] font-black uppercase tracking-[0.26em] text-red-400">
                  {phase === 'tearing' ? 'UNSEALING...' : 'CHARGING FOIL...'}
                </span>
              </div>
            )}

            {/* REVEALED PHASE: 3 Skill Cards Eject from Center with High-Stiffness Spring Bounce */}
            {phase === 'revealed' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full max-w-[404px] flex flex-col items-center"
              >
                <motion.div
                  initial={{ opacity: 0, y: -14, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                  className="text-center mb-5"
                >
                  <span className="text-[10px] font-black uppercase tracking-[0.24em] text-red-400 block">
                    STAR STREAM ACQUISITION
                  </span>
                  <h2 className="mt-1 text-xl font-black uppercase tracking-wider text-white">
                    3 SKILL CARDS PULLED
                  </h2>
                </motion.div>

                <div
                  style={{ perspective: '1000px' }}
                  className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap"
                >
                  {pulledCards.map((card, index) => (
                    <motion.div
                      key={card.id}
                      initial={{
                        scale: 0.14,
                        opacity: 0,
                        x: (1 - index) * 115,
                        y: 12,
                        rotateY: 180,
                        rotateZ: (index - 1) * -16,
                      }}
                      animate={{
                        scale: 0.94,
                        opacity: 1,
                        x: 0,
                        y: 0,
                        rotateY: 0,
                        rotateZ: 0,
                      }}
                      transition={{
                        delay: index * 0.14,
                        type: 'spring',
                        stiffness: 460,
                        damping: 16,
                        mass: 0.72,
                      }}
                      className="flex flex-col items-center"
                    >
                      <SkillCard
                        skill={card}
                        interactiveMode="showcase"
                        onCardClick={() => onInspectCard?.(card)}
                      />
                      <span className="mt-8 text-[10px] font-black uppercase tracking-wider text-amber-300">
                        {card.rarity ?? 'Rare'}
                      </span>
                    </motion.div>
                  ))}
                </div>

                <p className="mt-4 text-[11px] text-white/65 text-center">
                  Added to your Deck inventory. Tap any card to inspect.
                </p>

                <div className="mt-5 w-full max-w-[320px] flex items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRipPack}
                    className="flex-1 py-3 rounded-full bg-white/10 border border-white/25 text-xs font-black uppercase tracking-[0.14em] text-white inline-flex items-center justify-center gap-1.5 hover:bg-white/20 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Rip Another
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleReset}
                    className="flex-1 py-3 rounded-full bg-white text-black text-xs font-black uppercase tracking-[0.16em] hover:bg-zinc-200 cursor-pointer whitespace-nowrap"
                  >
                    Collect Cards
                  </motion.button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
