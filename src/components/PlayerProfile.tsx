import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Flame,
  HeartHandshake,
  RefreshCw,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  AlignmentState,
  Character,
  StoryState,
  WeeklyBiography,
} from '../types';
import { GIANT_STORIES } from '../data/stories';
import { BUTCHER_THRESHOLD, MERCIFUL_THRESHOLD } from '../utils/survivalSystem';

interface PlayerProfileProps {
  username: string;
  character: Character;
  wins: number;
  losses: number;
  winRate: number;
  xp: number;
  xpPerLevel: number;
  pvmVictories: number;
  activeUnspentStatPoints: number;
  alignment: AlignmentState;
  weeklyBiography: WeeklyBiography;
  storyState?: StoryState;
  onOpenStories?: () => void;
  onRefreshBiography: () => void;
  onOpenStatUpgrade: () => void;
  onClose: () => void;
}

export const PlayerProfile: React.FC<PlayerProfileProps> = ({
  username,
  character,
  wins,
  losses,
  winRate,
  xp,
  xpPerLevel,
  pvmVictories,
  activeUnspentStatPoints,
  alignment,
  weeklyBiography,
  storyState,
  onOpenStories,
  onRefreshBiography,
  onOpenStatUpgrade,
  onClose,
}) => {
  const isButcher = alignment.title === 'The Butcher' || alignment.title === 'Bloodstained';
  const isMerciful = alignment.title === 'The Merciful' || alignment.title === 'Mercy-Bound';
  const totalJudgments = alignment.kills + alignment.mercies;
  const killSharePct =
    totalJudgments > 0 ? Math.round((alignment.kills / totalJudgments) * 100) : 50;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[115] bg-black/90 flex items-center justify-center px-3.5 py-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Contender Profile and Weekly Biography"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 12 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[368px] max-h-[88dvh] overflow-y-auto no-scrollbar rounded-3xl bg-slate-950/65 backdrop-blur-xl border border-white/10 border-t border-t-white/20 p-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
      >
        {/* Top Back + Identity Header */}
        <div className="flex items-center justify-between gap-2.5 mb-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from profile modal"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-cyan-300/65 bg-slate-950 shrink-0 shadow-[0_0_16px_rgba(56,189,248,0.35)]">
              <img
                src="/avatar-player.jpg"
                alt={username}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 text-right">
              <h3 className="text-sm font-black tracking-tight text-white truncate">
                {username}
              </h3>
              <span
                className={`inline-block text-[10px] font-black uppercase tracking-[0.14em] ${
                  isButcher
                    ? 'text-rose-400'
                    : isMerciful
                      ? 'text-cyan-300'
                      : 'text-amber-300'
                }`}
              >
                Lv. {character.level} · {alignment.title}
              </span>
            </div>
          </div>
        </div>

        {/* Combat Metrics Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/5 border border-white/15 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55">
              <Trophy className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              Win Rate
            </div>
            <p className="mt-0.5 text-lg font-black italic text-white tabular-nums">
              {winRate}%
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/15 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55">
              <Swords className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
              Matches · PvM
            </div>
            <p className="mt-0.5 text-lg font-black italic text-white tabular-nums">
              {wins + losses} · {pvmVictories}
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/15 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55">
              <Award className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              Record
            </div>
            <p className="mt-0.5 text-sm font-black italic text-white tabular-nums">
              {wins}W - {losses}L
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/15 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55">
              <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
              Current XP
            </div>
            <p className="mt-0.5 text-sm font-black italic text-white tabular-nums">
              {xp} / {xpPerLevel}
            </p>
          </div>
        </div>

        {/* Alignment & Judgment Karma Section */}
        <section
          aria-label="Alignment and Judgment Record"
          className="mt-3 rounded-2xl bg-white/[0.04] border border-white/15 p-3"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-white/75">
              JUDGMENT ALIGNMENT
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                isButcher
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : isMerciful
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-white/10 border-white/25 text-white/85'
              }`}
            >
              {alignment.title}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-2">
            <div className="rounded-xl bg-rose-950/40 border border-rose-500/35 px-2.5 py-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-200">
                <Skull className="w-3 h-3 text-rose-400" aria-hidden="true" />
                Kills
              </span>
              <span className="font-mono text-xs font-black text-white tabular-nums">
                {alignment.kills}
              </span>
            </div>
            <div className="rounded-xl bg-cyan-950/40 border border-cyan-500/35 px-2.5 py-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-200">
                <HeartHandshake className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                Mercy
              </span>
              <span className="font-mono text-xs font-black text-white tabular-nums">
                {alignment.mercies}
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-cyan-500/35 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-rose-400 transition-all duration-300"
              style={{ width: `${killSharePct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[9px] text-white/55 font-mono">
            <span>{BUTCHER_THRESHOLD} Kills → The Butcher</span>
            <span>{MERCIFUL_THRESHOLD} Mercy → The Merciful</span>
          </div>
        </section>

        {/* Weekly / Season System Biography Section */}
        <section
          aria-label="Weekly System Biography"
          className="mt-3 rounded-2xl bg-gradient-to-b from-cyan-950/55 via-slate-950/90 to-black border border-cyan-400/40 p-3.5 shadow-[0_0_24px_rgba(34,211,238,0.16)]"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <BookOpen className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
              <span className="font-mono text-[10px] font-black uppercase tracking-[0.14em] text-cyan-200 truncate">
                WEEKLY BIOGRAPHY
              </span>
            </div>
            <button
              type="button"
              onClick={onRefreshBiography}
              aria-label="Regenerate weekly biography"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/40 text-[9px] font-bold uppercase tracking-wider text-cyan-200 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-2.5 h-2.5" aria-hidden="true" />
              Season Sync
            </button>
          </div>

          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/55">
            {weeklyBiography.seasonLabel}
          </p>
          <p className="mt-1 text-[11px] font-black uppercase tracking-wider text-amber-300">
            {weeklyBiography.headline}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/90 font-medium">
            “{weeklyBiography.text}”
          </p>
        </section>

        {/* Giant Stories (Fables) Accumulated */}
        {storyState && (
          <section
            aria-label="Giant Stories Accumulated"
            className="mt-3 rounded-2xl bg-amber-950/20 border border-amber-400/35 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.14em] text-amber-200">
                GIANT STORIES ({storyState.unlockedGiantStoryIds.length}/{GIANT_STORIES.length})
              </span>
              {onOpenStories && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStories();
                  }}
                  className="text-[10px] font-bold uppercase tracking-wider text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                >
                  Open Archive
                </button>
              )}
            </div>
            {storyState.unlockedGiantStoryIds.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {storyState.unlockedGiantStoryIds.map((id) => {
                  const found = GIANT_STORIES.find((g) => g.id === id);
                  if (!found) return null;
                  return (
                    <li
                      key={id}
                      className="text-[11px] font-semibold text-white/90 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{found.title}</span>
                      <span className="shrink-0 font-mono text-[9px] text-emerald-300">
                        {found.grade}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-white/60">
                Collect 5 matching Story Fragments from victories to awaken a Giant Story.
              </p>
            )}
          </section>
        )}

        {/* Recent Shattered / Spared Judgment Fates */}
        {alignment.recentJudgments.length > 0 && (
          <section
            aria-label="Recent Judgment Fates"
            className="mt-3 rounded-2xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.14em] text-white/65">
              <span>RECENT JUDGMENT LEDGER</span>
              <span className="font-mono text-rose-300">
                {alignment.shatteredNftIds.length} Shattered
              </span>
            </div>
            {alignment.recentJudgments.slice(0, 3).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 text-[11px] py-1 border-t border-white/10 first:border-t-0"
              >
                <span className="truncate text-white/85 font-semibold">
                  {entry.opponentName}
                </span>
                <span
                  className={`shrink-0 font-mono text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                    entry.choice === 'kill'
                      ? 'bg-rose-500/25 text-rose-200'
                      : 'bg-cyan-500/20 text-cyan-200'
                  }`}
                >
                  {entry.choice === 'kill' ? 'NFT SHATTERED' : 'SPARED · +MERCY'}
                </span>
              </div>
            ))}
          </section>
        )}

        {activeUnspentStatPoints > 0 && (
          <button
            type="button"
            onClick={onOpenStatUpgrade}
            className="mt-3 w-full py-2.5 rounded-full bg-amber-400 text-black text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-amber-300"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Spend {activeUnspentStatPoints} Stat Points
          </button>
        )}
      </motion.div>
    </motion.div>
  );
};
