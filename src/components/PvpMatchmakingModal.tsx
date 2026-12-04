import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Radio, Search, Sparkles, Swords, Wifi, X } from 'lucide-react';
import { Character } from '../types';
import { PVP_RADAR_BG_URL } from '../utils/skillCardVisuals';
import { CharacterCard } from './CharacterCard';

interface PvpMatchmakingModalProps {
  playerCharacter: Character;
  matchedOpponent: Character;
  onMatchReady: () => void;
  onCancel: () => void;
}

const SEARCH_MESSAGES = [
  'Opening Star Stream channel relay...',
  'Scanning Seoul Dome contenders near your rank...',
  'Calibrating WILL & psychological brackets...',
  'Target lock acquired! Synchronizing duel...',
];

export const PvpMatchmakingModal: React.FC<PvpMatchmakingModalProps> = ({
  playerCharacter,
  matchedOpponent,
  onMatchReady,
  onCancel,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [phase, setPhase] = useState<'searching' | 'found'>('searching');
  const [statusIdx, setStatusIdx] = useState(0);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    const step1 = window.setTimeout(() => setStatusIdx(1), 650);
    const step2 = window.setTimeout(() => setStatusIdx(2), 1350);
    const foundTimer = window.setTimeout(() => {
      setStatusIdx(3);
      setPhase('found');
    }, 2050);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(foundTimer);
    };
  }, []);

  const timerLabel = `00:${String(elapsedSec).padStart(2, '0')}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Online PVP Matchmaking Radar"
      className="fixed inset-0 z-[125] bg-black/94 flex items-center justify-center px-3.5 py-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 10 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-[392px] rounded-3xl border border-cyan-400/40 overflow-hidden bg-zinc-950 shadow-[0_28px_80px_rgba(0,0,0,0.98),0_0_40px_rgba(34,211,238,0.2)]"
      >
        {/* Cosmic Constellation Radar Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-50 bg-cover bg-center bg-cover-hq"
          style={{ backgroundImage: `url("${PVP_RADAR_BG_URL}")` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/65 to-black/95"
        />

        {/* Header */}
        <div className="relative z-10 px-4 py-3 border-b border-white/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_rgba(34,211,238,0.95)]" />
            <div>
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                {phase === 'searching' ? 'SEARCHING ONLINE PLAYERS' : 'CONTENDER LOCKED'}
              </h2>
              <p className="text-[10px] font-mono text-cyan-200/80 tabular-nums">
                CH-491 · ELAPSED {timerLabel}
              </p>
            </div>
          </div>

          {phase === 'searching' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel matchmaking"
              className="w-8 h-8 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Center Radar vs VS Matchup */}
        <div className="relative z-10 px-4 py-6 flex flex-col items-center text-center">
          {phase === 'searching' ? (
            <>
              <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                {/* Concentric Pulse Rings */}
                <motion.div
                  aria-hidden="true"
                  animate={{ scale: [0.65, 1.35], opacity: [0.85, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full border border-cyan-300/75"
                />
                <motion.div
                  aria-hidden="true"
                  animate={{ scale: [0.65, 1.35], opacity: [0.85, 0] }}
                  transition={{ duration: 1.6, delay: 0.8, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full border border-sky-400/60"
                />
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-2 rounded-full border-2 border-dashed border-cyan-400/55"
                />

                <div className="w-20 h-28 rounded-xl overflow-hidden border border-white/40 shadow-[0_0_24px_rgba(56,189,248,0.45)]">
                  <CharacterCard character={playerCharacter} />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/40 text-[10px] font-bold uppercase tracking-wider text-cyan-200 mb-2">
                <Radio className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                <span>PVP Star Stream Queue</span>
              </div>

              <p className="text-xs font-semibold text-white/90 min-h-[20px]">
                {SEARCH_MESSAGES[statusIdx]}
              </p>

              <div className="mt-4 w-full max-w-[260px] h-1.5 rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  initial={{ width: '12%' }}
                  animate={{ width: '92%' }}
                  transition={{ duration: 2, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-white to-sky-400"
                />
              </div>

              <button
                type="button"
                onClick={onCancel}
                className="mt-5 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                Cancel Search
              </button>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full space-y-4"
            >
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/55 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                Online Opponent Found
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 overflow-hidden py-1">
                <motion.div
                  initial={{ x: -72, opacity: 0, scale: 0.9 }}
                  animate={{ x: 0, opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-24 shadow-[0_14px_34px_rgba(34,211,238,0.28)]">
                    <CharacterCard character={playerCharacter} />
                  </div>
                  <p className="mt-1.5 text-[11px] font-black uppercase text-white truncate max-w-[115px]">
                    {playerCharacter.name}
                  </p>
                  <p className="text-[10px] text-cyan-300 font-mono tabular-nums">
                    WIL {playerCharacter.stats.wil} · PWR {playerCharacter.stats.pwr}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.14, type: 'spring', stiffness: 360, damping: 18 }}
                  className="flex flex-col items-center"
                >
                  <span className="font-crest italic text-2xl font-black text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.85)]">
                    VS
                  </span>
                  <Search className="w-3.5 h-3.5 text-white/50 mt-1" aria-hidden="true" />
                </motion.div>

                <motion.div
                  initial={{ x: 72, opacity: 0, scale: 0.9 }}
                  animate={{ x: 0, opacity: 1, scale: 1 }}
                  transition={{ delay: 0.08, type: 'spring', stiffness: 280, damping: 22 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-24 shadow-[0_14px_34px_rgba(244,63,94,0.34)]">
                    <CharacterCard character={matchedOpponent} />
                  </div>
                  <p className="mt-1.5 text-[11px] font-black uppercase text-rose-200 truncate max-w-[115px]">
                    {matchedOpponent.name}
                  </p>
                  <p className="text-[10px] text-rose-300 font-mono tabular-nums">
                    WIL {matchedOpponent.stats.wil} · PWR {matchedOpponent.stats.pwr}
                  </p>
                </motion.div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 min-h-[42px] rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={onMatchReady}
                  className="flex-1 min-h-[42px] px-4 rounded-full bg-white text-black hover:bg-zinc-200 text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(255,255,255,0.35)] cursor-pointer"
                >
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  <span>Proceed to Scenario</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
