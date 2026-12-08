import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Sword,
} from 'lucide-react';
import {
  FABLE_CODEX_ALTAR_BG,
  FABLE_CODEX_VISUALS,
  GIANT_STORIES,
  STORY_FRAGMENTS,
} from '../data/stories';
import { PlayerStats, StoryState } from '../types';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  canForgeGiantStory,
  computeGiantStoryStatBonuses,
} from '../utils/storySystem';
import { SkillCard3D } from './SkillCard3D';

interface StoriesModalProps {
  storyState: StoryState;
  onForgeGiantStory: (giantStoryId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

const STAT_LABELS: { key: keyof PlayerStats; label: string }[] = [
  { key: 'pwr', label: 'PWR' },
  { key: 'shd', label: 'SHD' },
  { key: 'gui', label: 'GUI' },
  { key: 'wil', label: 'WIL' },
];

const AstrolabeHaloSvg: React.FC<{ accentColor: string }> = ({ accentColor }) => (
  <svg
    viewBox="0 0 360 360"
    aria-hidden="true"
    className="w-full h-full overflow-visible"
  >
    <circle
      cx="180"
      cy="180"
      r="164"
      fill="none"
      stroke={accentColor}
      strokeOpacity="0.45"
      strokeWidth="1.5"
      strokeDasharray="12 8 3 8"
    />
    <circle
      cx="180"
      cy="180"
      r="138"
      fill="none"
      stroke="rgba(253, 224, 71, 0.35)"
      strokeWidth="1"
      strokeDasharray="4 6"
    />
    <polygon
      points="180,18 320,260 40,260"
      fill="none"
      stroke={accentColor}
      strokeOpacity="0.24"
      strokeWidth="1"
    />
    <polygon
      points="180,342 320,100 40,100"
      fill="none"
      stroke="rgba(253, 224, 71, 0.22)"
      strokeWidth="1"
    />
  </svg>
);

const StarDiamondPip: React.FC<{
  filled: boolean;
  accentColor: string;
  size?: 'sm' | 'lg';
}> = ({ filled, accentColor, size = 'sm' }) => {
  const dim = size === 'lg' ? 'w-5 h-5' : 'w-2.5 h-2.5';
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={dim}>
      <path
        d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2Z"
        fill={filled ? accentColor : 'rgba(255,255,255,0.08)'}
        stroke={filled ? '#fef08a' : 'rgba(255,255,255,0.28)'}
        strokeWidth={size === 'lg' ? '1.3' : '1.6'}
      />
    </svg>
  );
};

export const StoriesModal: React.FC<StoriesModalProps> = ({
  storyState,
  onForgeGiantStory,
  onClose,
}) => {
  const initialSelected = useMemo(() => {
    const ready = GIANT_STORIES.find((g) => canForgeGiantStory(storyState, g.id));
    return ready?.id ?? GIANT_STORIES[0].id;
  }, [storyState]);

  const [selectedStoryId, setSelectedStoryId] = useState<string>(initialSelected);
  const [notice, setNotice] = useState<string | null>(null);
  const [forgeBurstKey, setForgeBurstKey] = useState(0);

  const bonuses = computeGiantStoryStatBonuses(storyState.unlockedGiantStoryIds);
  const activeBonusPairs = STAT_LABELS.filter((s) => bonuses[s.key] > 0);
  const unlockedCount = storyState.unlockedGiantStoryIds.length;

  const activeStory =
    GIANT_STORIES.find((s) => s.id === selectedStoryId) ?? GIANT_STORIES[0];
  const activeFragment = STORY_FRAGMENTS[activeStory.requiredFragmentId];
  const activeVisual = FABLE_CODEX_VISUALS[activeStory.id];
  const activeCount = storyState.fragmentCounts[activeStory.requiredFragmentId] ?? 0;
  const activeUnlocked = storyState.unlockedGiantStoryIds.includes(activeStory.id);
  const activeReady = canForgeGiantStory(storyState, activeStory.id);
  const activePct = Math.min(
    100,
    Math.round((activeCount / activeStory.requiredCount) * 100)
  );

  const handleForge = (giantStoryId: string) => {
    triggerHapticImpact('heavy');
    const res = onForgeGiantStory(giantStoryId);
    if (res.ok) {
      playSoundEffect('chime');
      setForgeBurstKey((k) => k + 1);
    }
    setNotice(res.message);
  };

  const statRewardEntries = activeStory.statBuff
    ? STAT_LABELS.filter((s) => (activeStory.statBuff?.[s.key] ?? 0) > 0).map((s) => ({
        ...s,
        val: activeStory.statBuff?.[s.key] ?? 0,
      }))
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/92 flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Stories and Giant Fables Archive"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[1040px] h-[92dvh] max-h-[820px] rounded-3xl bg-[#130724]/95 border border-amber-300/30 border-t-amber-200/45 text-white shadow-[0_32px_96px_rgba(0,0,0,0.96)] flex flex-col overflow-hidden"
      >
        {/* Atmospheric Astral Codex Altar Backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            src={FABLE_CODEX_ALTAR_BG}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35 scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 65% 32%, rgba(20,9,38,0.58) 0%, rgba(10,4,22,0.94) 72%)',
            }}
          />
          <div
            className="animate-constellation-a absolute inset-0 opacity-75"
            style={{
              backgroundImage:
                'radial-gradient(1.5px 1.5px at 18% 28%, rgba(253,224,71,0.75) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 62% 18%, rgba(103,232,249,0.75) 0%, transparent 100%), radial-gradient(1px 1px at 84% 72%, rgba(232,121,249,0.65) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 36% 78%, rgba(255,255,255,0.6) 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Top Altar Navigation Bar */}
        <header className="relative z-20 px-4 sm:px-6 py-3 border-b border-white/15 bg-[#0e051c]/85 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHapticImpact('light');
              onClose();
            }}
            aria-label="Back from Stories and Fables"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <div className="text-center min-w-0 flex-1 px-1">
            <h2 className="font-crest text-sm sm:text-xl font-black uppercase tracking-[0.1em] sm:tracking-[0.18em] text-amber-200 truncate">
              STORIES &amp; FABLES<span className="hidden sm:inline"> CODEX</span>
            </h2>
            <p className="font-mono text-[10px] text-white/65 tabular-nums truncate">
              <span>{unlockedCount} / {GIANT_STORIES.length} Awakened</span>
              <span className="hidden sm:inline" aria-hidden="true"> · </span>
              <span className="hidden sm:inline">5 Fragments = 1 Fable</span>
            </p>
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Crown className="w-4 h-4 text-amber-300" aria-hidden="true" />
            {activeBonusPairs.length > 0 ? (
              <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                {activeBonusPairs.map((b) => `+${bonuses[b.key]} ${b.label}`).join(' · ')}
              </span>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/55 whitespace-nowrap">
                No Active Buffs Yet
              </span>
            )}
          </div>
        </header>

        {/* Main 2-Zone Astral Codex Workspace */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[315px_1fr] overflow-hidden">
          {/* LEFT / TOP ZONE: Constellation Spine Selector */}
          <aside
            aria-label="Giant Stories Constellation Spine"
            className="relative shrink-0 lg:h-full border-b lg:border-b-0 lg:border-r border-white/15 bg-[#0c0519]/75 backdrop-blur-md p-3 sm:p-4 lg:overflow-y-auto no-scrollbar"
          >
            <div className="hidden lg:flex items-center justify-between mb-3 px-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300/85">
                Constellation Chapters
              </span>
              <span className="font-mono text-[10px] text-white/45 tabular-nums">
                {GIANT_STORIES.length} Fables
              </span>
            </div>

            {/* Vertical Constellation Thread (Desktop) */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute left-[29px] top-16 bottom-20 w-[2px] bg-gradient-to-b from-cyan-400/50 via-amber-300/40 to-purple-500/40"
            />

            <div className="flex flex-row lg:flex-col gap-2.5 overflow-x-auto lg:overflow-x-visible no-scrollbar pb-1 lg:pb-0">
              {GIANT_STORIES.map((story) => {
                const fragment = STORY_FRAGMENTS[story.requiredFragmentId];
                const visual = FABLE_CODEX_VISUALS[story.id];
                const count = storyState.fragmentCounts[story.requiredFragmentId] ?? 0;
                const isUnlocked = storyState.unlockedGiantStoryIds.includes(story.id);
                const isReady = canForgeGiantStory(storyState, story.id);
                const isSelected = story.id === activeStory.id;

                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => {
                      triggerHapticImpact('light');
                      setSelectedStoryId(story.id);
                      setNotice(null);
                    }}
                    aria-pressed={isSelected}
                    className={`relative text-left shrink-0 w-[235px] lg:w-full rounded-2xl p-3 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#22103c]/95 border-amber-300/75 shadow-[0_10px_28px_rgba(0,0,0,0.65)]'
                        : isReady
                          ? 'bg-amber-950/35 border-amber-400/45 hover:border-amber-300/70'
                          : isUnlocked
                            ? 'bg-emerald-950/25 border-emerald-400/40 hover:border-emerald-300/65'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* Chapter Node */}
                      <div
                        style={{
                          borderColor: isSelected ? '#fde047' : fragment.accentColor,
                          boxShadow: isSelected ? `0 0 14px ${fragment.accentColor}` : undefined,
                        }}
                        className="relative z-10 w-7 h-7 rounded-full bg-[#0d061b] border-2 flex items-center justify-center font-crest text-[11px] font-black text-amber-100 shrink-0 mt-0.5"
                      >
                        {visual.chapterNumeral}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-[9px] uppercase tracking-wider text-white/55 truncate">
                            {story.grade} Fable
                          </span>
                          {isUnlocked ? (
                            <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-black uppercase text-emerald-300 shrink-0">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Awakened
                            </span>
                          ) : isReady ? (
                            <span className="font-mono text-[9px] font-black uppercase text-amber-300 shrink-0">
                              Ready!
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold text-amber-200/80 tabular-nums shrink-0">
                              {count}/{story.requiredCount}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-0.5 text-xs font-black text-white leading-snug line-clamp-2">
                          {story.title}
                        </h3>

                        {/* 5 Mini Constellation Star Pips */}
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: story.requiredCount }, (_, idx) => (
                              <StarDiamondPip
                                key={idx}
                                filled={isUnlocked || idx < count}
                                accentColor={isUnlocked ? '#34d399' : fragment.accentColor}
                                size="sm"
                              />
                            ))}
                          </div>
                          <span
                            className="font-mono text-[9px] truncate max-w-[110px]"
                            style={{ color: fragment.accentColor }}
                          >
                            {fragment.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Buff Summary for Mobile */}
            <div className="mt-2.5 lg:mt-4 rounded-xl bg-black/45 border border-white/10 p-2.5 lg:hidden">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold uppercase tracking-wider text-amber-300">
                  Active Fable Buffs
                </span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {activeBonusPairs.length > 0
                    ? activeBonusPairs.map((b) => `+${bonuses[b.key]} ${b.label}`).join(' · ')
                    : '0 Unlocked'}
                </span>
              </div>
            </div>
          </aside>

          {/* RIGHT ZONE: Illuminated Giant Fable Folio & Altar */}
          <div className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 sm:p-6 space-y-4">
            {notice && (
              <motion.div
                key={`notice-${forgeBurstKey}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
                className="rounded-xl bg-amber-500/20 border border-amber-300/60 px-3.5 py-2.5 text-xs font-bold text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.28)]"
              >
                {notice}
              </motion.div>
            )}

            <motion.section
              key={activeStory.id}
              aria-label={activeStory.title}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
                {/* Hero Illuminated Stage */}
                <div className="relative rounded-3xl overflow-hidden border border-white/20 bg-[#10061f]/90 shadow-[0_20px_56px_rgba(0,0,0,0.85)]">
                  {/* Panoramic Key Art Layer */}
                  <div className="relative min-h-[240px] sm:min-h-[268px] flex flex-col md:flex-row items-center justify-between gap-5 p-5 sm:p-6 overflow-hidden">
                    <img
                      src={activeVisual.artworkUrl}
                      alt={activeStory.title}
                      referrerPolicy="no-referrer"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090315]/95 via-[#0f0620]/82 to-[#090315]/88`}
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${activeVisual.auraGradient}`}
                    />

                    {/* Rotating Celestial Astrolabe Ring Behind Artifact */}
                    <motion.div
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                      className="pointer-events-none absolute bottom-4 right-1/2 translate-x-1/2 md:translate-x-0 md:bottom-auto md:-right-12 md:top-1/2 md:-translate-y-1/2 w-[260px] h-[260px] sm:w-[310px] sm:h-[310px] opacity-65"
                    >
                      <AstrolabeHaloSvg accentColor={activeFragment.accentColor} />
                    </motion.div>

                    {/* Left Editorial Lore Column */}
                    <div className="relative z-10 flex-1 min-w-0 space-y-2.5 text-left">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200/85">
                        <span>Chapter {activeVisual.chapterNumeral}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeStory.grade} Fable</span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: activeFragment.accentColor }}>
                          {activeVisual.constellationSign}
                        </span>
                      </div>

                      <h3 className="font-crest text-2xl sm:text-3xl font-black tracking-wide text-white leading-tight [text-wrap:balance]">
                        {activeStory.title}
                      </h3>

                      <p className="font-serif italic text-xs sm:text-sm text-amber-100/85">
                        {activeVisual.epigraph}
                      </p>

                      <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-[46ch]">
                        {activeStory.lore}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px]">
                        <span className="font-mono text-white/65">
                          Trial: <strong className="text-white">{activeFragment.triggerHint}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Right Relic Showcase (3D Card OR Sculpted Stat Crest) */}
                    <div className="relative z-10 shrink-0 flex flex-col items-center justify-center">
                      {activeStory.rewardSkillCard ? (
                        <div className="flex flex-col items-center">
                          <div className="scale-[0.92] sm:scale-100 origin-center">
                            <SkillCard3D
                              skill={{
                                ...activeStory.rewardSkillCard,
                                id: `preview-${activeStory.id}`,
                              }}
                              isRevealed
                              showControls
                            />
                          </div>
                          <span className="mt-1.5 font-mono text-[9px] uppercase tracking-widest text-amber-200/80">
                            Drag 360° · Mythic Fable Relic
                          </span>
                        </div>
                      ) : (
                        <div
                          style={{
                            boxShadow: `0 16px 40px rgba(${activeVisual.glowRgb}, 0.35), inset 0 1px 0 rgba(255,255,255,0.25)`,
                          }}
                          className="w-[205px] rounded-2xl border border-amber-300/45 bg-[#120824]/90 backdrop-blur-md p-4 text-center space-y-3"
                        >
                          <div className="w-12 h-12 mx-auto rounded-xl bg-gradient-to-b from-amber-300/25 to-purple-900/40 border border-amber-300/50 flex items-center justify-center">
                            {activeStory.id === 'giant-unbreakable-wall' ? (
                              <Shield className="w-6 h-6 text-cyan-300" aria-hidden="true" />
                            ) : (
                              <Flame className="w-6 h-6 text-amber-300" aria-hidden="true" />
                            )}
                          </div>
                          <div>
                            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200/85">
                              Constellation Blessing
                            </p>
                            <div className="mt-2 grid grid-cols-2 gap-1.5">
                              {statRewardEntries.map((entry) => (
                                <div
                                  key={entry.key}
                                  className="rounded-lg bg-white/[0.06] border border-white/15 py-1.5 px-2"
                                >
                                  <span className="block font-crest text-base font-black text-emerald-300 tabular-nums leading-none">
                                    +{entry.val}
                                  </span>
                                  <span className="block font-mono text-[9px] font-bold text-white/65 mt-0.5">
                                    {entry.label}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 5-Node Constellation Progress Arc + Forging Ritual Footer */}
                  <div className="relative z-10 px-5 sm:px-6 py-4 bg-[#0b0417]/92 border-t border-white/15 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                          Fragment Resonance · “{activeFragment.name}”
                        </p>
                        <p className="text-xs text-white/75 mt-0.5">
                          {activeStory.rewardSummary}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-black text-amber-200 tabular-nums">
                        {activeUnlocked ? '5 / 5 Awakened' : `${activeCount} / ${activeStory.requiredCount} (${activePct}%)`}
                      </span>
                    </div>

                    {/* 5 Connected Constellation Star Nodes */}
                    <div className="relative flex items-center justify-between gap-2 px-2 py-2">
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-[2px] bg-white/15 overflow-hidden"
                      >
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: activeUnlocked
                              ? '100%'
                              : `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    ((Math.min(activeCount, activeStory.requiredCount) - 1) /
                                      Math.max(1, activeStory.requiredCount - 1)) *
                                      100
                                  )
                                )}%`,
                            backgroundColor: activeUnlocked ? '#34d399' : activeFragment.accentColor,
                            boxShadow: `0 0 10px ${activeUnlocked ? '#34d399' : activeFragment.accentColor}`,
                          }}
                        />
                      </div>
                      {Array.from({ length: activeStory.requiredCount }, (_, idx) => {
                        const lit = activeUnlocked || idx < activeCount;
                        return (
                          <div
                            key={`star-node-${idx}`}
                            className={`relative z-10 w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                              lit
                                ? 'bg-[#1a0d30] border-amber-300/75 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                                : 'bg-[#090414] border-white/20'
                            }`}
                          >
                            <StarDiamondPip
                              filled={lit}
                              accentColor={activeUnlocked ? '#34d399' : activeFragment.accentColor}
                              size="lg"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Forge CTA or Awakened Seal */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2 text-xs text-white/75">
                        {activeStory.rewardType === 'stat_buff' ? (
                          <Shield className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                        ) : (
                          <Sword className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {activeUnlocked
                            ? 'This Giant Fable is woven permanently into your Incarnation.'
                            : activeReady
                              ? 'All 5 Star Fragments resonate—ready to forge your Giant Fable!'
                              : `Win Arena or PvM clashes (${activeFragment.triggerHint}) to gather ${Math.max(0, activeStory.requiredCount - activeCount)} more.`}
                        </span>
                      </div>

                      {activeUnlocked ? (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-black uppercase tracking-wider text-emerald-300 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Awakened
                        </span>
                      ) : activeReady ? (
                        <button
                          type="button"
                          onClick={() => handleForge(activeStory.id)}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-[0.14em] inline-flex items-center gap-1.5 shadow-[0_0_24px_rgba(251,191,36,0.55)] cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          Forge Fable
                        </button>
                      ) : (
                        <span className="px-3.5 py-2 rounded-xl bg-white/[0.05] border border-white/15 font-mono text-[11px] font-bold text-white/55 tabular-nums whitespace-nowrap">
                          {activeCount}/{activeStory.requiredCount} Collected
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recent Story Fragments Chronicle Feed */}
                <section
                  aria-label="Recent Story Fragments"
                  className="rounded-2xl bg-[#110722]/85 border border-white/15 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-amber-200/90">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                      <span>Star Stream Chronicle Log</span>
                    </div>
                    <span className="font-mono text-[10px] text-white/45 tabular-nums">
                      {storyState.recentGrants.length} Recorded
                    </span>
                  </div>

                  {storyState.recentGrants.length === 0 ? (
                    <p className="text-xs text-white/55">
                      No fragments inscribed yet. Enter Arena duels or PVM hunts to carve your first Giant Story.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {storyState.recentGrants.slice(0, 4).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 text-xs py-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">{entry.fragmentName}</p>
                            <p className="text-[11px] text-white/60 truncate">{entry.reason}</p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                            {entry.newCount}/{entry.requiredCount}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
            </motion.section>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
