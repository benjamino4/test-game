import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  Coins,
  RefreshCw,
  Skull,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { MONSTER_ROSTER, MONSTER_TIER_STYLES } from '../data/monsters';
import { MonsterDefinition } from '../types';
import {
  getMonsterBadOmenArena,
  shouldHideMonsterInfo,
} from '../utils/pvmEngine';
import { ArenaBackdropLayer } from './ArenaBackdropLayer';
import { CharacterCard } from './CharacterCard';

interface PvmEncounterModalProps {
  encounterMonster: MonsterDefinition;
  pvmVictories: number;
  onRerollOmen: () => void;
  onStartPvmBattle: (monster: MonsterDefinition) => void;
  onClose: () => void;
}

export const PvmEncounterModal: React.FC<PvmEncounterModalProps> = ({
  encounterMonster,
  pvmVictories,
  onRerollOmen,
  onStartPvmBattle,
  onClose,
}) => {
  const [activeView, setActiveView] = useState<'omen' | 'bestiary'>('omen');
  const [selectedBestiaryId, setSelectedBestiaryId] = useState<string>(
    encounterMonster.id
  );

  const omenArena = getMonsterBadOmenArena(encounterMonster);
  const tierStyle = MONSTER_TIER_STYLES[encounterMonster.tier];
  const isHidden = shouldHideMonsterInfo(encounterMonster.character);

  const inspectedMonster =
    MONSTER_ROSTER.find((m) => m.id === selectedBestiaryId) ??
    MONSTER_ROSTER[0];
  const inspectedArena = getMonsterBadOmenArena(inspectedMonster);
  const inspectedStyle = MONSTER_TIER_STYLES[inspectedMonster.tier];
  const inspectedHidden = shouldHideMonsterInfo(inspectedMonster.character);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center px-3.5 py-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="PVM Monster Hunt & Bad Omen"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 320, damping: 25 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[392px] max-h-[90vh] rounded-3xl bg-zinc-950/95 border border-white/25 overflow-hidden flex flex-col shadow-[0_28px_70px_rgba(0,0,0,0.98)]"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/15 bg-black/60 flex items-center justify-between gap-2 shrink-0">
          <div>
            <div className="flex items-center gap-1.5">
              <Skull className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                PVM HUNT · BAD OMEN
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-white/55 tabular-nums">
              Monsters Slain: <span className="text-white font-bold">{pvmVictories}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PVM Hunt"
            className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-view Switcher */}
        <div className="px-4 pt-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/[0.06] border border-white/15">
            <button
              type="button"
              onClick={() => setActiveView('omen')}
              className={`min-h-[32px] rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeView === 'omen'
                  ? 'bg-white text-black'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              Omen Sighting
            </button>
            <button
              type="button"
              onClick={() => setActiveView('bestiary')}
              className={`min-h-[32px] rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeView === 'bestiary'
                  ? 'bg-white text-black'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Bestiary (5)
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 no-scrollbar">
          {activeView === 'omen' ? (
            <>
              {/* Bad Omen Arena Foreshadowing Preview + Monster Card */}
              <div
                className={`relative rounded-2xl border ${tierStyle.borderClass} overflow-hidden p-3.5`}
                style={{
                  boxShadow: `0 16px 36px rgba(0,0,0,0.85), 0 0 24px ${tierStyle.glowColor}`,
                }}
              >
                <ArenaBackdropLayer arena={omenArena} compact />

                <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${tierStyle.badgeClass}`}
                  >
                    {tierStyle.label}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-white/85">
                    {omenArena.scenarioCode}
                  </span>
                </div>

                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-[116px] shrink-0">
                    <CharacterCard
                      character={encounterMonster.character}
                      stats={encounterMonster.character.stats}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                        {omenArena.name}
                      </p>
                      <h3 className="font-crest text-lg font-extrabold uppercase tracking-wide text-white leading-tight">
                        {encounterMonster.character.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-white/75">
                        {encounterMonster.difficultyLabel}
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/65 border border-white/15 p-2 space-y-1">
                      <p className="text-[10px] text-white/80 leading-snug">
                        {omenArena.foreshadowHint ?? omenArena.subtitle}
                      </p>
                      <p className="text-[10px] font-mono text-amber-200/90 tabular-nums">
                        HP: {isHidden ? '?? / ??' : `${encounterMonster.character.maxVit} VIT`} · Drop:{' '}
                        {Math.round(encounterMonster.dropRate * 100)}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Victory Rewards & Exclusive Monster Skills */}
              <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">
                    Bounty &amp; Exclusive Drops
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-black italic text-amber-300 tabular-nums">
                    <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    +{encounterMonster.rewardCoins} · +{encounterMonster.rewardXp} XP
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {encounterMonster.exclusiveSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-xl bg-black/60 border border-white/15 px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold text-white truncate">
                          {skill.name}
                        </span>
                        <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="mt-0.5 text-[10px] text-cyan-300 font-semibold">
                        {skill.effect}
                      </p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-wider text-white/50">
                        {skill.rarity} · Monster Only
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
                <button
                  type="button"
                  onClick={onRerollOmen}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white/10 border border-white/25 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-1.5 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  New Omen
                </button>
                <button
                  type="button"
                  onClick={() => onStartPvmBattle(encounterMonster)}
                  className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-300/60 text-xs font-black uppercase tracking-[0.16em] text-white inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(244,63,94,0.45)] transition-colors cursor-pointer"
                >
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  Confront Monster
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Bestiary Category Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {MONSTER_ROSTER.map((monster) => {
                  const selected = monster.id === inspectedMonster.id;
                  return (
                    <button
                      key={monster.id}
                      type="button"
                      onClick={() => setSelectedBestiaryId(monster.id)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-white text-black border-white'
                          : 'bg-white/10 text-white/80 border-white/20 hover:bg-white/15'
                      }`}
                    >
                      {monster.tier}
                    </button>
                  );
                })}
              </div>

              {/* Bestiary Selected Monster View */}
              <div
                className={`relative rounded-2xl border ${inspectedStyle.borderClass} overflow-hidden p-3.5`}
              >
                <ArenaBackdropLayer arena={inspectedArena} compact />
                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-[112px] shrink-0">
                    <CharacterCard
                      character={inspectedMonster.character}
                      stats={inspectedMonster.character.stats}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider ${inspectedStyle.badgeClass}`}
                    >
                      {inspectedStyle.label}
                    </span>
                    <h3 className="font-crest text-base font-extrabold uppercase text-white leading-tight">
                      {inspectedMonster.character.name}
                    </h3>
                    <p className="text-[11px] text-white/75 leading-snug">
                      {inspectedMonster.character.lore}
                    </p>
                    <p className="text-[10px] font-mono text-amber-200 tabular-nums">
                      Omen: {inspectedArena.name}
                    </p>
                    <p className="text-[10px] font-mono text-cyan-200 tabular-nums">
                      Rate: {inspectedMonster.encounterWeight}% · Life:{' '}
                      {inspectedHidden ? '??' : `${inspectedMonster.character.maxVit} HP`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-3 space-y-2">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/65">
                  Exclusive Monster Skills ({Math.round(inspectedMonster.dropRate * 100)}% Lucky Drop)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {inspectedMonster.exclusiveSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-xl bg-black/60 border border-white/15 p-2"
                    >
                      <p className="text-[11px] font-extrabold text-white truncate">
                        {skill.name}
                      </p>
                      <p className="text-[10px] font-semibold text-cyan-300 mt-0.5">
                        {skill.effect}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartPvmBattle(inspectedMonster)}
                className="w-full min-h-[42px] px-4 rounded-xl bg-white text-black text-xs font-black uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                <Swords className="w-4 h-4" aria-hidden="true" />
                Challenge {inspectedMonster.character.name}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
