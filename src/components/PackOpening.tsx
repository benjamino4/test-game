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
import { Coins, RotateCcw, Sparkles } from 'lucide-react';
import { PackBurstCanvas, PackBurstCanvasHandle } from './PackBurstCanvas';
import { SkillCard } from './SkillCard';
import { SkillCardData } from '../types';
import {
  getCardEruptionVectors,
  getHighestRarity,
  getRarityFXProfile,
} from '../utils/packEffects';

const CARD_PACK_IMAGE_URL =
  '/assets/aistudio/A_realistic_sealed_trading_card_pack_made_of_premium_foil_an_10a2c7d9.jpg';
const DARK_CARD_BACK_URL =
  '/assets/aistudio/Dark_tarot_card_back_design_symmetrical_pattern_glowing_red_da5f7ebf.jpg';

// Tightly traces the physical foil pouch silhouette (crimped top/bottom seals + slightly tapered collar)
const FOIL_PACK_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%, 0% 15%, 2.8% 7.5%, 1% 4%)';

// Upper 25% foil tear collar with jagged serrated foil teeth along the bottom seam
const TOP_PEEL_CLIP =
  'polygon(3.5% 1%, 96.5% 0.5%, 99% 4%, 97.2% 7.5%, 100% 15%, 100% 25%, 88% 23%, 76% 26.5%, 60% 21.5%, 44% 26.5%, 28% 22%, 14% 26%, 0% 24%, 0% 15%, 2.8% 7.5%, 1% 4%)';

// Lower 76% foil pouch matching the exact serrated tear teeth along its top mouth
const BOTTOM_POUCH_CLIP =
  'polygon(0% 24%, 14% 26%, 28% 22%, 44% 26.5%, 60% 21.5%, 76% 26.5%, 88% 23%, 100% 25%, 100% 85%, 97.2% 92.5%, 99% 96%, 96.5% 100%, 3.5% 100%, 1% 96%, 2.8% 92.5%, 0% 85%)';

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

type PackPhase = 'idle' | 'charging' | 'peeling' | 'popping' | 'revealed';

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
  const [isScreenShaking, setIsScreenShaking] = useState(false);

  const timersRef = useRef<number[]>([]);
  const packRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const burstCanvasRef = useRef<PackBurstCanvasHandle>(null);
  const prefersReducedMotion = useReducedMotion();

  const isOpening = phase !== 'idle';
  const peakRarity = getHighestRarity(pulledCards);
  const rarityFx = getRarityFXProfile(peakRarity);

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

  const getStageCenter = () => {
    const el = stageRef.current;
    if (!el) {
      return { cx: window.innerWidth / 2, cy: window.innerHeight * 0.45 };
    }
    const rect = el.getBoundingClientRect();
    return {
      cx: rect.width / 2,
      cy: rect.height * 0.44,
    };
  };

  const handleRipPack = async () => {
    if (phase === 'charging' || phase === 'peeling' || phase === 'popping') {
      return;
    }

    clearTimers();
    burstCanvasRef.current?.clear();
    setIsScreenShaking(false);
    setPhase('charging');

    // Emit initial seam sparks as the foil laser charges across the collar
    const sparkTimer = window.setTimeout(() => {
      if (!prefersReducedMotion) {
        const { cx, cy } = getStageCenter();
        burstCanvasRef.current?.spawnSeamSparks(cx, cy - 42);
      }
    }, 180);
    timersRef.current.push(sparkTimer);

    try {
      const cardsPromise = Promise.resolve(onRipPack());
      const minChargePromise = new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, prefersReducedMotion ? 160 : 480);
        timersRef.current.push(id);
      });

      const [cards] = await Promise.all([cardsPromise, minChargePromise]);
      const resolvedRarity = getHighestRarity(cards);

      setPulledCards(cards);
      setPhase('peeling');

      if (!prefersReducedMotion) {
        setIsScreenShaking(true);
        const shakeStopTimer = window.setTimeout(() => {
          setIsScreenShaking(false);
        }, 300);
        timersRef.current.push(shakeStopTimer);

        window.requestAnimationFrame(() => {
          const { cx, cy } = getStageCenter();
          burstCanvasRef.current?.spawnPackBurst(resolvedRarity, cx, cy - 32);
        });
      }

      const popTimer = window.setTimeout(() => {
        setPhase('popping');
      }, prefersReducedMotion ? 150 : 760);

      const revealTimer = window.setTimeout(() => {
        setPhase('revealed');
      }, prefersReducedMotion ? 340 : 1680);

      timersRef.current.push(popTimer, revealTimer);
    } catch {
      clearTimers();
      burstCanvasRef.current?.clear();
      setIsScreenShaking(false);
      setPhase('idle');
    }
  };

  const handleReset = () => {
    clearTimers();
    burstCanvasRef.current?.clear();
    setIsScreenShaking(false);
    setPhase('idle');
    setPulledCards([]);
  };

  const showPackStage =
    phase === 'charging' || phase === 'peeling' || phase === 'popping';
  const showCardsStage = phase === 'popping' || phase === 'revealed';

  const ceremonyOverlay = (
    <AnimatePresence>
      {isOpening && (
        <motion.div
          ref={stageRef}
          data-pack-phase={phase}
          role="dialog"
          aria-modal="true"
          aria-label="Abyssal Foil Skill Pack Opening"
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            x: isScreenShaking ? [-9, 9, -7, 6, -3, 0] : 0,
            y: isScreenShaking ? [4, -5, 3, -2, 0] : 0,
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.18 },
            x: { duration: 0.28, ease: 'easeOut' },
            y: { duration: 0.28, ease: 'easeOut' },
          }}
          className="fixed inset-0 z-[125] bg-black/94 backdrop-blur-2xl flex flex-col items-center justify-center px-3 py-5 overflow-hidden"
        >
          {/* 60FPS Foil Confetti & Star Stream Spark Canvas */}
          <PackBurstCanvas ref={burstCanvasRef} />

          {/* Ambient Rarity Spotlight Bloom */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === 'peeling'
                ? { scale: [0.9, 1.65, 1.35], opacity: [0.5, 0.95, 0.55] }
                : phase === 'popping' || phase === 'revealed'
                  ? { scale: 1.25, opacity: 0.48 }
                  : { scale: [0.95, 1.15, 0.95], opacity: [0.35, 0.65, 0.35] }
            }
            transition={{ duration: 0.65, ease: 'easeOut' }}
            style={{
              background: `radial-gradient(circle, ${rarityFx.glowRgba} 0%, rgba(220, 38, 38, 0.25) 45%, transparent 72%)`,
            }}
            className="pointer-events-none absolute w-[420px] h-[420px] rounded-full blur-3xl z-0"
          />

          {/* Rotating Volumetric God Rays on Peel & Card Eruption */}
          {(phase === 'peeling' || phase === 'popping') && !prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.3, rotate: 0 }}
              animate={{
                opacity:
                  phase === 'peeling' ? [0, rarityFx.rayOpacity, 0.7] : [0.7, 0],
                scale: phase === 'peeling' ? [0.4, 1.35] : 1.55,
                rotate: 58,
              }}
              transition={{ duration: 1.15, ease: 'easeOut' }}
              style={{
                backgroundImage: `repeating-conic-gradient(from 0deg, ${rarityFx.primaryColor}44 0deg 10deg, transparent 10deg 26deg, rgba(255,255,255,0.28) 26deg 32deg, transparent 32deg 48deg)`,
                maskImage:
                  'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 45%, transparent 72%)',
                WebkitMaskImage:
                  'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 45%, transparent 72%)',
              }}
              className="pointer-events-none absolute w-[520px] h-[520px] rounded-full z-10"
            />
          )}

          {/* Brief Reality Light Flash Right as the Foil Seal Rips Open */}
          <AnimatePresence>
            {phase === 'peeling' && (
              <motion.div
                key="peel-impact-flash"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.85, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32, ease: 'easeOut' }}
                style={{
                  background: `radial-gradient(circle at 50% 44%, rgba(255,255,255,0.95) 0%, ${rarityFx.glowRgba} 40%, transparent 78%)`,
                }}
                className="pointer-events-none absolute inset-0 z-40"
              />
            )}
          </AnimatePresence>

          {/* STAGE 1, 2 & LAUNCH: CHARGING, 3D FOIL PEEL, AND OPEN POUCH RECEDING AS CARDS ERUPT */}
          <AnimatePresence>
            {showPackStage && (
              <motion.div
                key="pack-peel-stage"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={
                  phase === 'popping'
                    ? { y: 155, scale: 0.78, opacity: 0 }
                    : { y: 0, scale: 1, opacity: 1 }
                }
                exit={{ y: 165, scale: 0.75, opacity: 0 }}
                transition={
                  phase === 'popping'
                    ? { duration: 0.52, delay: 0.18, ease: [0.32, 0, 0.67, 0] }
                    : { duration: 0.22 }
                }
                className={`${
                  phase === 'popping'
                    ? 'pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10'
                    : 'relative z-20 flex flex-col items-center justify-center'
                }`}
              >
                {/* Dual Expanding Shockwave Rings at Tear Seam */}
                {phase === 'peeling' && !prefersReducedMotion && (
                  <>
                    <motion.div
                      aria-hidden="true"
                      initial={{ scale: 0.2, opacity: 0.95 }}
                      animate={{ scale: 3.4, opacity: 0 }}
                      transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                      style={{ borderColor: '#ffffff' }}
                      className="pointer-events-none absolute top-[24%] w-28 h-28 rounded-full border-2 shadow-[0_0_24px_rgba(255,255,255,0.9)] z-30"
                    />
                    <motion.div
                      aria-hidden="true"
                      initial={{ scale: 0.25, opacity: 0.9 }}
                      animate={{ scale: 2.8, opacity: 0 }}
                      transition={{
                        duration: 0.68,
                        delay: 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ borderColor: rarityFx.primaryColor }}
                      className="pointer-events-none absolute top-[24%] w-28 h-28 rounded-full border-[3px] z-30"
                    />
                  </>
                )}

                {/* Pack Container with 3D Perspective */}
                <div
                  style={{
                    perspective: '1100px',
                    filter: `drop-shadow(0 24px 36px rgba(0, 0, 0, 0.96)) drop-shadow(0 0 28px ${rarityFx.glowRgba})`,
                  }}
                  className="relative w-[192px] sm:w-[214px] aspect-[2/3]"
                >
                  {/* Charging Kinetic Tremble Wrapper */}
                  <motion.div
                    animate={
                      phase === 'charging' && !prefersReducedMotion
                        ? {
                            x: [-4, 5, -8, 8, -10, 10, -5, 0],
                            y: [1, -2, 2, -3, 2, -2, 0],
                            rotate: [-1.8, 2, -3, 3.2, -3.5, 3.5, 0],
                            scale: [1, 1.03, 1.01, 1.06, 1.04, 1.09],
                          }
                        : { x: 0, y: 0, rotate: 0, scale: 1.08 }
                    }
                    transition={{ duration: 0.46, ease: 'easeInOut' }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative w-full h-full"
                  >
                    {/* Blinding Interior Star Stream Core Light Pouring Out of Torn Mouth */}
                    {(phase === 'peeling' || phase === 'popping') && (
                      <>
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0, scaleX: 0.3, scaleY: 0.4 }}
                          animate={{
                            opacity: [0, 1, 0.92],
                            scaleX: [0.4, 1.18, 1.06],
                            scaleY: [0.4, 1.85, 1.5],
                          }}
                          transition={{ duration: 0.42, ease: 'easeOut' }}
                          style={{
                            background: `radial-gradient(ellipse at center, #ffffff 0%, ${rarityFx.primaryColor} 45%, transparent 75%)`,
                            boxShadow: `0 0 42px 14px ${rarityFx.glowRgba}`,
                          }}
                          className="pointer-events-none absolute top-[18%] -inset-x-4 h-14 rounded-full blur-md z-10"
                        />
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0, scaleY: 0.2 }}
                          animate={{ opacity: [0, 0.95, 0.4], scaleY: [0.3, 1.7, 2.0] }}
                          transition={{ duration: 0.56, ease: 'easeOut' }}
                          style={{
                            background: `linear-gradient(to top, ${rarityFx.primaryColor}aa, rgba(255,255,255,0.68), transparent)`,
                          }}
                          className="pointer-events-none absolute -top-28 inset-x-3 h-40 blur-xl z-10 origin-bottom"
                        />
                      </>
                    )}

                    {/* Lower Foil Pouch (Recoils Downward as Seal Rips) */}
                    <motion.div
                      animate={
                        phase === 'peeling' || phase === 'popping'
                          ? {
                              y: 14,
                              scale: 1.02,
                              rotateX: -6,
                            }
                          : { y: 0, scale: 1, rotateX: 0 }
                      }
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 14,
                      }}
                      style={{
                        clipPath:
                          phase === 'peeling' || phase === 'popping'
                            ? BOTTOM_POUCH_CLIP
                            : FOIL_PACK_CLIP,
                      }}
                      className="relative w-full h-full overflow-hidden bg-zinc-950 z-20"
                    >
                      <img
                        src={CARD_PACK_IMAGE_URL}
                        alt="Opening Abyssal Foil Card Pack"
                        referrerPolicy="no-referrer"
                        style={PACK_IMAGE_CROP_STYLE}
                      />

                      {/* Inner Rim Highlight along Torn Foil Lip */}
                      {(phase === 'peeling' || phase === 'popping') && (
                        <div
                          aria-hidden="true"
                          style={{
                            background: `linear-gradient(to bottom, #ffffff 0%, ${rarityFx.primaryColor} 14%, transparent 32%)`,
                          }}
                          className="pointer-events-none absolute inset-x-0 top-[21%] h-10 opacity-90 mix-blend-screen"
                        />
                      )}
                    </motion.div>

                    {/* Laser Seam Ignition Line during Charging */}
                    {phase === 'charging' && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ scaleX: 0, opacity: 0.6 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          boxShadow:
                            '0 0 18px #ffffff, 0 0 36px rgba(239, 68, 68, 0.95)',
                        }}
                        className="pointer-events-none absolute top-[23.5%] -inset-x-2 h-[3px] origin-left rounded-full bg-gradient-to-r from-red-400 via-white to-cyan-300 z-30"
                      />
                    )}

                    {/* 3D Peeling Top Foil Strip (Curls Backward & Tears Diagonally Away) */}
                    {phase === 'peeling' && (
                      <motion.div
                        key="top-peel-flap"
                        initial={{
                          x: 0,
                          y: 0,
                          rotateX: 0,
                          rotateZ: 0,
                          opacity: 1,
                        }}
                        animate={
                          prefersReducedMotion
                            ? { y: -60, opacity: 0 }
                            : {
                                x: [0, 32, 138],
                                y: [0, -38, -160],
                                rotateX: [0, -64, -148],
                                rotateZ: [0, -16, -34],
                                opacity: [1, 1, 0],
                              }
                        }
                        transition={{
                          duration: 0.66,
                          ease: [0.22, 1, 0.36, 1],
                        }}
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
                          referrerPolicy="no-referrer"
                          style={PACK_IMAGE_CROP_STYLE}
                        />
                        {/* Metallic Foil Underside Glint as Flap Curls Back */}
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.85, 0.98] }}
                          transition={{ duration: 0.38 }}
                          style={{
                            background:
                              'linear-gradient(125deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.9) 45%, rgba(248,113,113,0.65) 100%)',
                          }}
                          className="absolute inset-0 mix-blend-screen"
                        />
                      </motion.div>
                    )}
                  </motion.div>
                </div>

                {phase !== 'popping' && (
                  <motion.span
                    key={phase}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 text-[11px] font-black uppercase tracking-[0.26em] text-red-300 drop-shadow-[0_0_10px_rgba(239,68,68,0.85)]"
                  >
                    {phase === 'peeling' ? 'UNSEALING FOIL...' : 'CHARGING SEAL...'}
                  </motion.span>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* STAGE 3 & 4: CARDS ERUPTING FROM PACK MOUTH + 3D FLIP REVEAL */}
          {showCardsStage && (
            <div className="relative z-20 w-full max-w-[404px] flex flex-col items-center">
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                className="text-center mb-4"
              >
                <span
                  style={{ color: rarityFx.primaryColor }}
                  className="text-[10px] font-black uppercase tracking-[0.24em] block"
                >
                  STAR STREAM ACQUISITION · {peakRarity.toUpperCase()} PULL
                </span>
                <h2 className="mt-1 text-xl font-black uppercase tracking-wider text-white">
                  {pulledCards.length} SKILL CARDS PULLED
                </h2>
              </motion.div>

              {/* 3-Card Heroic Fan Container (Fits Cleanly Inside 390px Mobile) */}
              <div
                style={{ perspective: '1200px' }}
                className="relative flex items-center justify-center w-full py-2"
              >
                <div className="flex items-center justify-center -space-x-2 sm:space-x-3">
                  {pulledCards.map((card, index) => {
                    const vec = getCardEruptionVectors(index, pulledCards.length);
                    const cardFx = getRarityFXProfile(card.rarity);

                    return (
                      <motion.div
                        key={card.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0, scale: vec.finalScale }
                            : {
                                x: vec.originX,
                                y: vec.originY,
                                scale: 0.2,
                                rotateZ: -12,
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
                                scale: [0.2, 0.98, vec.finalScale],
                                rotateZ: [-12, vec.finalRotate * 1.35, vec.finalRotate],
                                opacity: [0, 1, 1],
                              }
                        }
                        transition={{
                          delay: prefersReducedMotion ? 0 : vec.delay,
                          duration: prefersReducedMotion ? 0.2 : 0.72,
                          times: [0, 0.56, 1],
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          zIndex: index === 1 ? 30 : 20,
                        }}
                        className="relative flex flex-col items-center"
                      >
                        {/* Per-Card Rarity Pop Halo Ring on Reveal */}
                        {!prefersReducedMotion && (
                          <motion.div
                            aria-hidden="true"
                            initial={{ scale: 0.3, opacity: 0 }}
                            animate={{ scale: [0.3, 1.55], opacity: [0.95, 0] }}
                            transition={{
                              delay: vec.delay + 0.26,
                              duration: 0.5,
                              ease: 'easeOut',
                            }}
                            style={{
                              borderColor: cardFx.primaryColor,
                              boxShadow: `0 0 26px ${cardFx.glowRgba}`,
                            }}
                            className="pointer-events-none absolute top-6 w-28 h-28 rounded-full border-2 z-0"
                          />
                        )}

                        {/* 3D Card-Back -> Front Flipper */}
                        <motion.div
                          initial={
                            prefersReducedMotion ? { rotateY: 0 } : { rotateY: 180 }
                          }
                          animate={
                            prefersReducedMotion
                              ? { rotateY: 0 }
                              : { rotateY: [180, 180, 0] }
                          }
                          transition={{
                            delay: prefersReducedMotion ? 0 : vec.delay,
                            duration: prefersReducedMotion ? 0.15 : 0.7,
                            times: [0, 0.32, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          style={{ transformStyle: 'preserve-3d' }}
                          className="relative w-32 h-44"
                        >
                          {/* Back Face (Visible During Initial Launch from Pack) */}
                          <div
                            aria-hidden="true"
                            style={{
                              backfaceVisibility: 'hidden',
                              WebkitBackfaceVisibility: 'hidden',
                              transform: 'rotateY(180deg)',
                              backgroundImage: `url("${DARK_CARD_BACK_URL}")`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                            className="absolute inset-0 rounded-xl border-2 border-red-500/80 shadow-[0_0_24px_rgba(239,68,68,0.65)]"
                          />

                          {/* Front Face (SkillCard) */}
                          <div
                            style={{
                              backfaceVisibility: 'hidden',
                              WebkitBackfaceVisibility: 'hidden',
                              boxShadow: `0 0 26px ${cardFx.glowRgba}`,
                            }}
                            className="relative w-full h-full rounded-xl"
                          >
                            <SkillCard
                              skill={card}
                              interactiveMode="showcase"
                              showReflection={false}
                              onCardClick={() => onInspectCard?.(card)}
                            />
                          </div>
                        </motion.div>

                        {/* Rarity Badge */}
                        <motion.span
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: prefersReducedMotion ? 0 : vec.delay + 0.44,
                            duration: 0.22,
                          }}
                          className={`mt-2 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${cardFx.badgeClassName}`}
                        >
                          {card.rarity ?? 'Rare'}
                        </motion.span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons Appear Once Cards Settle */}
              <motion.div
                initial={false}
                animate={{
                  opacity: phase === 'revealed' ? 1 : 0,
                  y: phase === 'revealed' ? 0 : 12,
                }}
                transition={{ duration: 0.24 }}
                style={{
                  pointerEvents: phase === 'revealed' ? 'auto' : 'none',
                }}
                className="mt-4 w-full flex flex-col items-center"
              >
                <p className="text-[11px] text-white/65 text-center">
                  Added to your Deck inventory. Tap any card to inspect.
                </p>

                <div className="mt-4 w-full max-w-[320px] flex items-center gap-2.5">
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
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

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
            Hover or drag across the sealed pack to tilt its foil sheen, or tap to peel open 3 Skill Cards.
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
              <button
                ref={packRef}
                type="button"
                aria-label="Rip open Abyssal Foil Skill Pack"
                onClick={handleRipPack}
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
                className="group relative w-[138px] sm:w-[150px] aspect-[2/3] cursor-pointer select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-xl bg-transparent border-0 p-0"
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

                      {/* Subtle Tear Seam Hint Line across Upper Collar */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-[24%] h-[2px] bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-40 group-hover:opacity-95 transition-opacity"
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
              </button>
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

      {typeof document !== 'undefined'
        ? createPortal(ceremonyOverlay, document.body)
        : null}
    </>
  );
};
