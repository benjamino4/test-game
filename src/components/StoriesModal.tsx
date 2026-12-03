import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Crown,
  Shield,
  Sparkles,
  Sword,
} from 'lucide-react';
import { GIANT_STORIES, STORY_FRAGMENTS } from '../data/stories';
import { PlayerStats, StoryState } from '../types';
import {
  canForgeGiantStory,
  computeGiantStoryStatBonuses,
} from '../utils/storySystem';
import { SkillCard } from './SkillCard';

interface StoriesModalProps {
  storyState: StoryState;
  onForgeGiantStory: (giantStoryId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

const STAT_LABELS: { key: keyof PlayerStats; label: string }[] = [
  { key: 'str', label: 'STR' },
  { key: 'agi', label: 'AGI' },
  { key: 'wis', label: 'WIS' },
  { key: 'vit', label: 'VIT' },
  { key: 'cha', label: 'CHA' },
  { key: 'luk', label: 'LUK' },
];

export const StoriesModal: React.FC<StoriesModalProps> = ({
  storyState,
  onForgeGiantStory,
  onClose,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const bonuses = computeGiantStoryStatBonuses(storyState.unlockedGiantStoryIds);
  const activeBonusPairs = STAT_LABELS.filter((s) => bonuses[s.key] > 0);
  const unlockedCount = storyState.unlockedGiantStoryIds.length;

  const handleForge = (giantStoryId: string) => {
    const res = onForgeGiantStory(giantStoryId);
    setNotice(res.message);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/90 flex items-center justify-center px-3.5 py-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Stories and Giant Fables Archive"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[376px] max-h-[88dvh] overflow-y-auto no-scrollbar rounded-3xl bg-zinc-950/95 border border-amber-400/35 p-4 text-white shadow-[0_24px_64px_rgba(0,0,0,0.95)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from Stories and Fables"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <div className="text-right min-w-0">
            <h2 className="font-crest text-lg font-extrabold uppercase tracking-[0.14em] text-amber-200 leading-none">
              STORIES &amp; FABLES
            </h2>
            <p className="mt-1 font-mono text-[10px] text-white/60 tabular-nums">
              {unlockedCount} / {GIANT_STORIES.length} Giant Stories Awakened
            </p>
          </div>
        </div>

        {/* Active Permanent Stat Buffs Summary */}
        <div className="mt-3 rounded-2xl bg-white/[0.04] border border-white/15 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
              <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Active Fable Stat Buffs
            </span>
            <span className="font-mono text-[10px] text-white/55 tabular-nums">
              5 Fragments = 1 Giant Story
            </span>
          </div>
          {activeBonusPairs.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
              {activeBonusPairs.map((item) => (
                <span key={item.key}>
                  +{bonuses[item.key]} {item.label}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-white/60">
              Win Arena or PvM battles to earn Story Fragments and forge Giant Stories.
            </p>
          )}
        </div>

        {notice && (
          <div
            role="status"
            className="mt-2.5 rounded-xl bg-amber-500/15 border border-amber-300/50 px-3 py-2 text-[11px] font-semibold text-amber-100"
          >
            {notice}
          </div>
        )}

        {/* Giant Stories List */}
        <div className="mt-3 space-y-3">
          {GIANT_STORIES.map((story) => {
            const fragment = STORY_FRAGMENTS[story.requiredFragmentId];
            const count = storyState.fragmentCounts[story.requiredFragmentId] ?? 0;
            const isUnlocked = storyState.unlockedGiantStoryIds.includes(story.id);
            const isReady = canForgeGiantStory(storyState, story.id);
            const pct = Math.min(100, Math.round((count / story.requiredCount) * 100));

            return (
              <section
                key={story.id}
                aria-label={story.title}
                className={`rounded-2xl p-3.5 border transition-colors ${
                  isUnlocked
                    ? 'bg-emerald-950/20 border-emerald-400/45'
                    : isReady
                      ? 'bg-amber-950/25 border-amber-400/65'
                      : 'bg-white/[0.03] border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/60">
                      <span>{story.grade} Fable</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: fragment.accentColor }}>
                        {fragment.name}
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-black tracking-tight text-white leading-snug">
                      {story.title}
                    </h3>
                  </div>

                  {isUnlocked ? (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Awakened
                    </span>
                  ) : (
                    <span className="shrink-0 font-mono text-xs font-black text-amber-300 tabular-nums">
                      {count}/{story.requiredCount}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-[11px] text-white/70 leading-relaxed">
                  {story.lore}
                </p>

                {/* How to Earn Fragment */}
                <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/60">
                  <span>Earn: {fragment.triggerHint}</span>
                </div>

                {/* Progress Bar */}
                <div className="mt-1.5 w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isUnlocked
                        ? 'bg-emerald-400'
                        : isReady
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                    }`}
                    style={{ width: isUnlocked ? '100%' : `${pct}%` }}
                  />
                </div>

                {/* Reward Preview */}
                <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    {story.rewardType === 'stat_buff' ? (
                      <Shield className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    ) : (
                      <Sword className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-[11px] font-bold text-white/90 leading-snug">
                      {story.rewardSummary}
                    </span>
                  </div>

                  {isReady && (
                    <button
                      type="button"
                      onClick={() => handleForge(story.id)}
                      className="shrink-0 px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      Forge Fable
                    </button>
                  )}
                </div>

                {story.rewardSkillCard && (
                  <div className="mt-2.5 flex items-center justify-center">
                    <div className="scale-[0.82] -my-3">
                      <SkillCard
                        skill={{
                          ...story.rewardSkillCard,
                          id: `preview-${story.id}`,
                        }}
                        interactiveMode="showcase"
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Recent Story Fragments Earned */}
        {storyState.recentGrants.length > 0 && (
          <section
            aria-label="Recent Story Fragments"
            className="mt-3 rounded-2xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-white/70">
              <BookOpen className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              <span>Recent Story Fragments</span>
            </div>
            {storyState.recentGrants.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 text-[11px] py-1 border-t border-white/10 first:border-t-0"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{entry.fragmentName}</p>
                  <p className="text-[10px] text-white/55 truncate">{entry.reason}</p>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                  {entry.newCount}/{entry.requiredCount}
                </span>
              </div>
            ))}
          </section>
        )}
      </motion.div>
    </motion.div>
  );
};
