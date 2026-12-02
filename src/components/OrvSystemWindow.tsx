import React from 'react';
import { motion } from 'motion/react';
import { Minus, Square, X } from 'lucide-react';

interface OrvSystemWindowLine {
  label?: string;
  value: string;
}

export interface OrvSystemWindowAction {
  id: string;
  label: string;
  sublabel?: string;
  tone?: 'danger' | 'mercy' | 'primary';
  onClick: () => void;
}

interface OrvSystemWindowProps {
  title?: string;
  systemTag?: string;
  variant?: 'cyan' | 'judgment';
  lines?: OrvSystemWindowLine[];
  buttonLabel?: string;
  onAccept?: () => void;
  onClose?: () => void;
  actions?: OrvSystemWindowAction[];
  requireChoice?: boolean;
}

const DEFAULT_LINES: OrvSystemWindowLine[] = [
  { label: 'CATEGORY', value: 'Main' },
  { label: 'CLEAR CONDITION', value: 'Defeat the opponent' },
  { label: 'FAILURE', value: 'Death' },
];

export const OrvSystemWindow: React.FC<OrvSystemWindowProps> = ({
  title = 'MAIN SCENARIO #1',
  systemTag = '<STAR STREAM // SYS>',
  variant = 'cyan',
  lines = DEFAULT_LINES,
  buttonLabel = 'ACCEPT',
  onAccept,
  onClose,
  actions,
  requireChoice = false,
}) => {
  const handleDismiss = requireChoice ? undefined : (onClose ?? onAccept);
  const isJudgment = variant === 'judgment';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orv-scenario-title"
    >
      {/* Violent Star Stream Materialization: 0.4s Horizontal Jitter + White Reality Flash */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: 1,
          scale: 1,
          x: [-15, 15, -10, 10, -5, 5, 0],
        }}
        exit={{
          opacity: 0,
          scale: 0.92,
          x: [0, -14, 14, 0],
          transition: { duration: 0.16, ease: 'linear' },
        }}
        transition={{
          opacity: { duration: 0.18, ease: 'easeOut' },
          scale: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
          x: {
            duration: 0.4,
            times: [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1],
            ease: 'linear',
          },
        }}
        className="relative w-full max-w-[366px]"
      >
        {/* Intense Cyan/Crimson Hologram Outer Glow (Hugs Aggressive Cut Corners) */}
        <div
          className="relative"
          style={{
            filter: isJudgment
              ? 'drop-shadow(0 0 24px rgba(244, 63, 94, 0.55)) drop-shadow(0 0 46px rgba(0, 200, 255, 0.4))'
              : 'drop-shadow(0 0 24px rgba(0, 200, 255, 0.65)) drop-shadow(0 0 50px rgba(0, 200, 255, 0.45))',
          }}
        >
          {/* Sharp 2px Solid White Border Following Aggressive Cut Corners */}
          <div className="orv-window-clip p-[2px] bg-white/80">
            {/* Deep Translucent Cyan/Obsidian Liquid Glass Hologram Body */}
            <div
              className={`relative orv-window-clip backdrop-blur-2xl border-2 border-white/80 px-5 pt-4 pb-5 text-white overflow-hidden ${
                isJudgment ? 'bg-slate-950/85' : 'bg-cyan-900/40'
              }`}
              style={{
                boxShadow: isJudgment
                  ? '0 0 50px rgba(244, 63, 94, 0.45), inset 0 0 22px rgba(255, 255, 255, 0.22), inset 0 0 48px rgba(0, 200, 255, 0.25)'
                  : '0 0 50px rgba(0, 200, 255, 0.6), inset 0 0 20px rgba(255, 255, 255, 0.3), inset 0 0 44px rgba(0, 200, 255, 0.28)',
              }}
            >
              {/* Liquid Glass Specular Sheen & Subtle Holographic Scanlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  backgroundImage: isJudgment
                    ? 'linear-gradient(135deg, rgba(244,63,94,0.18) 0%, rgba(0,210,255,0.12) 48%, rgba(15,23,42,0.4) 100%), repeating-linear-gradient(0deg, rgba(165,243,252,0.06) 0px, rgba(165,243,252,0.06) 1px, transparent 1px, transparent 4px)'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(0,210,255,0.08) 38%, rgba(6,78,120,0.18) 100%), repeating-linear-gradient(0deg, rgba(165,243,252,0.06) 0px, rgba(165,243,252,0.06) 1px, transparent 1px, transparent 4px)',
                }}
              />

              {/* Star Stream Ambient Pulse */}
              <motion.div
                aria-hidden="true"
                animate={{ opacity: [0.35, 0.75, 0.35] }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  boxShadow: isJudgment
                    ? 'inset 0 0 36px rgba(244, 63, 94, 0.32)'
                    : 'inset 0 0 32px rgba(0, 210, 255, 0.35)',
                }}
              />

              {/* Brief White Flash Overlay Upon Materialization */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{
                  duration: 0.26,
                  times: [0, 0.25, 1],
                  ease: 'easeOut',
                }}
                className="pointer-events-none absolute inset-0 bg-white z-30"
              />

              {/* Top Bar: Star Stream Tag + Glowing Glass [-] [□] [X] Controls */}
              <div className="relative z-10 flex items-center justify-between gap-2 pb-2">
                <span
                  className={`font-mono text-[10px] font-bold uppercase tracking-[0.22em] ${
                    isJudgment ? 'text-rose-200' : 'text-cyan-100'
                  }`}
                  style={{
                    textShadow: isJudgment
                      ? '0 0 10px rgba(244, 63, 94, 0.85)'
                      : '0 0 10px rgba(0, 200, 255, 0.85)',
                  }}
                >
                  {systemTag}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!handleDismiss}
                    onClick={handleDismiss}
                    aria-label="Minimize system window"
                    className={`w-6 h-6 rounded-none bg-cyan-300/15 backdrop-blur-md border border-white/80 text-white flex items-center justify-center shadow-[0_0_12px_rgba(0,200,255,0.55),inset_0_0_8px_rgba(255,255,255,0.3)] transition-all ${
                      handleDismiss ? 'hover:bg-white/25 cursor-pointer' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                  </button>
                  <div
                    aria-hidden="true"
                    className="w-6 h-6 rounded-none bg-cyan-300/15 backdrop-blur-md border border-white/80 text-white flex items-center justify-center shadow-[0_0_12px_rgba(0,200,255,0.55),inset_0_0_8px_rgba(255,255,255,0.3)]"
                  >
                    <Square className="w-3 h-3" strokeWidth={2.4} />
                  </div>
                  <button
                    type="button"
                    disabled={!handleDismiss}
                    onClick={handleDismiss}
                    aria-label="Close system window"
                    className={`w-6 h-6 rounded-none bg-cyan-300/15 backdrop-blur-md border border-white/80 text-white flex items-center justify-center shadow-[0_0_12px_rgba(0,200,255,0.55),inset_0_0_8px_rgba(255,255,255,0.3)] transition-all ${
                      handleDismiss ? 'hover:bg-white/25 cursor-pointer' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Bold Spaced-Out Cinematic Title */}
              <h2
                id="orv-scenario-title"
                className="relative z-10 mt-2 font-crest text-[20px] font-black uppercase tracking-[0.2em] text-white text-left leading-tight"
                style={{
                  textShadow: isJudgment
                    ? '0 0 14px rgba(255, 255, 255, 0.7), 0 0 24px rgba(244, 63, 94, 0.8)'
                    : '0 0 14px rgba(255, 255, 255, 0.65), 0 0 24px rgba(0, 200, 255, 0.85)',
                }}
              >
                {title}
              </h2>

              {/* Thick Solid White Horizontal Divider */}
              <div className="relative z-10 my-3.5 h-[3px] w-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]" />

              {/* Monospace Left-Aligned Structured List */}
              <div
                className="relative z-10 space-y-2.5 text-left font-mono text-xs text-white leading-relaxed"
                style={{
                  textShadow:
                    '0 0 8px rgba(0, 200, 255, 0.75), 0 1px 3px rgba(0, 0, 0, 0.85)',
                }}
              >
                {lines.map((line, index) => (
                  <p key={index} className="text-white tracking-wide">
                    {line.label ? (
                      <>
                        <span className="font-bold uppercase tracking-[0.08em] text-white">
                          {line.label}:
                        </span>{' '}
                        <span className="font-semibold text-white">{line.value}</span>
                      </>
                    ) : (
                      <span className="font-bold text-white">{line.value}</span>
                    )}
                  </p>
                ))}
              </div>

              {/* Dual Choice Actions (KILL / SPARE) or Single ACCEPT Button */}
              {actions && actions.length > 0 ? (
                <div className="relative z-10 mt-5 grid grid-cols-2 gap-2.5">
                  {actions.map((action) => {
                    const toneClass =
                      action.tone === 'danger'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.65)]'
                        : action.tone === 'mercy'
                          ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 border-white shadow-[0_0_24px_rgba(34,211,238,0.55)]'
                          : 'bg-white hover:bg-cyan-50 text-black border-white shadow-[0_0_24px_rgba(255,255,255,0.55)]';

                    return (
                      <motion.button
                        key={action.id}
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ y: 2, scale: 0.97 }}
                        onClick={action.onClick}
                        className={`py-3 px-2 rounded-none border-2 font-mono flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${toneClass}`}
                      >
                        <span className="text-xs font-black uppercase tracking-[0.26em] leading-none">
                          {action.label}
                        </span>
                        {action.sublabel && (
                          <span className="text-[9px] font-bold tracking-wide opacity-90 leading-tight text-center">
                            {action.sublabel}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01, backgroundColor: '#ecfeff' }}
                  whileTap={{ y: 2, scale: 0.98 }}
                  onClick={onAccept}
                  className="relative z-10 mt-6 w-full py-3 rounded-none bg-white text-black font-mono text-xs font-black uppercase tracking-[0.3em] border-2 border-white shadow-[0_0_24px_rgba(255,255,255,0.55)] cursor-pointer"
                >
                  {buttonLabel}
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
