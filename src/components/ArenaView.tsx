import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Layers,
  Lock,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Wind,
} from 'lucide-react';
import { ArenaBackdropLayer } from './ArenaBackdropLayer';
import { ArenaVfxCanvas, ArenaVfxCanvasHandle } from './ArenaVfxCanvas';
import { CharacterCard } from './CharacterCard';
import { OrvSystemWindow } from './OrvSystemWindow';
import { SkillCard } from './SkillCard';
import {
  computeCombatStatsPreview,
  computePvmRetreatPenalty,
  mergeSystemOverride,
} from '../utils/battleEngine';
import {
  AlignmentState,
  ArenaBackdropConfig,
  ArenaFighterState,
  BattleMode,
  BattleResultResponse,
  CombatAction,
  GrantedFragmentRecord,
  JudgmentChoice,
  MonsterDefinition,
  PlayerStats,
  SkillCardData,
  SystemOverrideConfig,
  TurnPhase,
} from '../types';

const DARK_CARD_BACK_URL =
  '/assets/aistudio/Dark_tarot_card_back_design_symmetrical_pattern_glowing_red_da5f7ebf.jpg';

export interface ArenaFloatingPop {
  id: number;
  text: string;
  tone: 'damage' | 'block';
}

export interface ArenaViewProps {
  arenaPitRef: React.RefObject<HTMLDivElement | null>;
  vfxCanvasRef: React.RefObject<ArenaVfxCanvasHandle | null>;
  opponentCardBoxRef: React.RefObject<HTMLDivElement | null>;
  playerCardBoxRef: React.RefObject<HTMLDivElement | null>;
  playerDropZoneRef: React.RefObject<HTMLDivElement | null>;
  systemOverride: SystemOverrideConfig;
  opponent: ArenaFighterState;
  player: ArenaFighterState;
  turn: TurnPhase;
  playerAction: CombatAction | null;
  opponentAction: CombatAction | null;
  isShaking: boolean;
  isChromaticAberration: boolean;
  activeArena: ArenaBackdropConfig;
  arenaStatusNote: string | null;
  scenarioTriggerBanner: ArenaBackdropConfig | null;
  isSkillWarpActive: boolean;
  isClashFlash: boolean;
  isCritCrimsonFlash: boolean;
  currentPrediction: { hudWhisper: string };
  studyCounterReason: string | null;
  opponentBurnDamage: number;
  opponentStunnedTurns: number;
  activeMonster: MonsterDefinition | null;
  oppHpHidden: boolean;
  battleMode: BattleMode;
  matchResult: 'VICTORY' | 'DEFEAT' | 'ESCAPED' | null;
  turnBadgeText: string;
  isTimeDilation: boolean;
  opponentLockedIn: boolean;
  oppDefeated: boolean;
  playerDefeated: boolean;
  critShockwaveId: number | null;
  opponentPop: ArenaFloatingPop | null;
  opponentZoneSkill: SkillCardData | null;
  isHoveringPlayerZone: boolean;
  isDraggingSkill: boolean;
  playerZoneSkill: SkillCardData | null;
  playerHpPct: number;
  inMatchStatBuffs: Partial<PlayerStats>;
  activeSummon: { hp: number; dmg: number } | null;
  graveyardPulse: boolean;
  shieldImpactId: number | null;
  playerPop: ArenaFloatingPop | null;
  arenaPreview: ReturnType<typeof computeCombatStatsPreview>;
  liveFleeChancePct: number;
  isDrawingCard: boolean;
  graveyardFlyingSkill: SkillCardData | null;
  hand: SkillCardData[];
  poppedSkillId: string | null;
  pendingJudgment: {
    opponent: { id: string; name: string; level: number };
    droppedCoins: number;
  } | null;
  alignment: AlignmentState;
  battleRewards: BattleResultResponse | null;
  skillLevelUpCount: number;
  monsterDropCard: SkillCardData | null;
  earnedStoryGrant: {
    grant: GrantedFragmentRecord;
    readyToUnlock: boolean;
    forgedStoryTitle?: string;
  } | null;
  showArenaForfeitConfirm: boolean;
  playerCoins: number;
  onArenaHubButtonClick: () => void;
  onUnequipSkillToHand: () => void;
  onSelectPlayerAction: (action: CombatAction) => void;
  onLockIn: () => void;
  onEquipSkillCard: (skill: SkillCardData) => void;
  onSetPoppedSkillId: React.Dispatch<React.SetStateAction<string | null>>;
  onSetIsDraggingSkill: React.Dispatch<React.SetStateAction<boolean>>;
  onUpdateHover: (point: { x: number; y: number }) => boolean;
  onSkillDrop: (skill: SkillCardData, point: { x: number; y: number }) => void;
  onResolveJudgment: (choice: JudgmentChoice) => void;
  onForgeGiantStory: (giantStoryId: string) => { ok: boolean; message: string };
  onPlayAgain: () => void;
  onReturnToDashboard: () => void;
  onSetShowArenaForfeitConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  onConfirmArenaPvmForfeit: () => void;
}

function getFanLayout(idx: number, total: number) {
  if (total <= 1) return { angle: 0, offsetY: 0, zIndex: 20 };
  const center = (total - 1) / 2;
  const dist = idx - center;
  const angle = dist * (total > 3 ? 6 : 8);
  const offsetY = Math.round(Math.abs(dist) * 4);
  const zIndex = 10 + Math.round(10 - Math.abs(dist));
  return { angle, offsetY, zIndex };
}

export const ArenaView: React.FC<ArenaViewProps> = ({
  arenaPitRef,
  vfxCanvasRef,
  opponentCardBoxRef,
  playerCardBoxRef,
  playerDropZoneRef,
  systemOverride,
  opponent,
  player,
  turn,
  playerAction,
  opponentAction,
  isShaking,
  isChromaticAberration,
  activeArena,
  arenaStatusNote,
  scenarioTriggerBanner,
  isSkillWarpActive,
  isClashFlash,
  isCritCrimsonFlash,
  currentPrediction,
  studyCounterReason,
  opponentBurnDamage,
  opponentStunnedTurns,
  activeMonster,
  oppHpHidden,
  battleMode,
  matchResult,
  turnBadgeText,
  isTimeDilation,
  opponentLockedIn,
  oppDefeated,
  playerDefeated,
  critShockwaveId,
  opponentPop,
  opponentZoneSkill,
  isHoveringPlayerZone,
  isDraggingSkill,
  playerZoneSkill,
  playerHpPct,
  inMatchStatBuffs,
  activeSummon,
  graveyardPulse,
  shieldImpactId,
  playerPop,
  arenaPreview,
  liveFleeChancePct,
  isDrawingCard,
  graveyardFlyingSkill,
  hand,
  poppedSkillId,
  pendingJudgment,
  alignment,
  battleRewards,
  skillLevelUpCount,
  monsterDropCard,
  earnedStoryGrant,
  showArenaForfeitConfirm,
  playerCoins,
  onArenaHubButtonClick,
  onUnequipSkillToHand,
  onSelectPlayerAction,
  onLockIn,
  onEquipSkillCard,
  onSetPoppedSkillId,
  onSetIsDraggingSkill,
  onUpdateHover,
  onSkillDrop,
  onResolveJudgment,
  onForgeGiantStory,
  onPlayAgain,
  onReturnToDashboard,
  onSetShowArenaForfeitConfirm,
  onConfirmArenaPvmForfeit,
}) => {
  const liveOverride = mergeSystemOverride(systemOverride);
  const hideEnemyStats =
    liveOverride.hideStatsMode === 'Enemy Only' ||
    liveOverride.hideStatsMode === 'All';
  const hidePlayerStats =
    liveOverride.hideStatsMode === 'Player Only' ||
    liveOverride.hideStatsMode === 'All';
  const hasFakeEnemyHp =
    liveOverride.fakeEnemyHp !== null || liveOverride.fakeEnemyMaxHp !== null;
  const shownOppHp = liveOverride.fakeEnemyHp ?? opponent.character.currentVit;
  const shownOppMaxHp = liveOverride.fakeEnemyMaxHp ?? opponent.character.maxVit;
  const shownOppHpPct = Math.max(
    0,
    Math.min(100, Math.round((shownOppHp / Math.max(1, shownOppMaxHp)) * 100))
  );
  const effectiveOppHpHidden =
    (oppHpHidden || hideEnemyStats) &&
    !hasFakeEnemyHp &&
    opponent.character.currentVit > 0;

  const isBattleCameraActive =
    turn === 'OPPONENT_THINKING' || turn === 'RESOLVING';
  const showPlayerHexShield =
    playerAction === 'GUARD' &&
    (turn === 'OPPONENT_THINKING' || turn === 'RESOLVING');
  const showOpponentHexShield =
    opponentAction === 'GUARD' && turn === 'RESOLVING';

  return (
    <div
      style={{ perspective: '1200px' }}
      className="font-ios h-[100dvh] max-h-[100dvh] bg-black text-white flex items-center justify-center sm:py-2 overflow-hidden"
    >
      {/* Hidden SVG Chromatic Aberration Filter (feColorMatrix + feOffset RGB Split) */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter
            id="arena-chromatic-aberration"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redOnly"
            />
            <feOffset in="redOnly" dx="-7" dy="-2" result="redShifted" />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenOnly"
            />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueOnly"
            />
            <feOffset in="blueOnly" dx="7" dy="2" result="blueShifted" />
            <feBlend in="redShifted" in2="greenOnly" mode="screen" result="rgBlend" />
            <feBlend in="rgBlend" in2="blueShifted" mode="screen" />
          </filter>
        </defs>
      </svg>

      {/* Pure Black Arena Pit with Chromatic Aberration, Camera Zoom/Tilt & Impact Shake */}
      <motion.div
        ref={arenaPitRef}
        animate={{
          scale: isBattleCameraActive ? 1.1 : 1,
          rotateX: isBattleCameraActive ? 5 : 0,
          rotateZ: isBattleCameraActive ? -2 : 0,
          x: isShaking ? [-10, 10, -10, 10, 0] : 0,
          y: isShaking ? [3, -4, 3, -3, 0] : 0,
        }}
        transition={{
          scale: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          rotateX: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          rotateZ: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          x: { duration: 0.36, ease: 'easeOut' },
          y: { duration: 0.36, ease: 'easeOut' },
        }}
        className="gpu-accelerated w-full max-w-[404px] h-[100dvh] max-h-[100dvh] sm:h-[min(844px,95dvh)] sm:max-h-[844px] sm:rounded-[32px] sm:border sm:border-white/15 bg-black flex flex-col justify-between px-3 pt-1.5 pb-1.5 relative overflow-hidden"
        style={{
          transformStyle: 'preserve-3d',
          filter: isChromaticAberration
            ? 'url(#arena-chromatic-aberration)'
            : undefined,
          boxShadow:
            'inset 0 0 80px rgba(0, 0, 0, 0.92), 0 30px 80px rgba(0, 0, 0, 0.95)',
        }}
      >
        {/* Dynamic 10-Stage Arena Backdrop (Default, 5 PVM Bad Omens, 5 Hidden Scenario Auto-Shifts) */}
        <ArenaBackdropLayer arena={activeArena} />

        {/* Arena Status / Cursed Backlash Toast */}
        <AnimatePresence>
          {arenaStatusNote && (
            <motion.div
              key="arena-status-note"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="pointer-events-none absolute top-2 inset-x-4 z-[93] rounded-full bg-rose-950/92 border border-rose-400/70 px-3 py-1 text-center font-mono text-[10px] font-bold text-rose-100 shadow-xl"
            >
              {arenaStatusNote}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Mid-Battle Scenario Trigger / Arena Environment Alert */}
        <AnimatePresence>
          {scenarioTriggerBanner && (
            <motion.div
              key={`scenario-banner-${scenarioTriggerBanner.id}`}
              initial={{ opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute top-[32%] inset-x-4 z-[92] rounded-2xl bg-black/92 border-2 border-red-400/80 px-3.5 py-2 text-center shadow-[0_0_32px_rgba(239,68,68,0.55)]"
            >
              <span className="block font-mono text-[9px] font-black uppercase tracking-[0.24em] text-red-300">
                {scenarioTriggerBanner.scenarioCode ?? 'HIDDEN SCENARIO TRIGGERED'}
              </span>
              <span className="mt-0.5 block font-crest text-base font-extrabold uppercase tracking-[0.14em] text-white">
                {scenarioTriggerBanner.name}
              </span>
              <span className="mt-0.5 block text-[10px] text-white/75">
                {scenarioTriggerBanner.subtitle}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 60FPS HTML5 Canvas VFX Layer (Crit Red Shards + Block Sparks) */}
        <ArenaVfxCanvas ref={vfxCanvasRef} />

        {/* Skill Activation Radial Flash Overlay (GPU opacity/transform only, no backdrop-filter) */}
        <AnimatePresence>
          {isSkillWarpActive && (
            <motion.div
              key="skill-lens-warp"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: [0, 1, 0.85, 0], scale: [1.06, 1.01, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="gpu-accelerated pointer-events-none absolute inset-0 z-[12]"
              style={{
                background:
                  'radial-gradient(circle at 50% 52%, rgba(34,211,238,0.22) 0%, transparent 66%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Dramatic Pulsing Vignette (Intensifies During Clash) */}
        <motion.div
          aria-hidden="true"
          animate={
            isBattleCameraActive
              ? { opacity: [0.75, 1, 0.78] }
              : { opacity: 0.65 }
          }
          transition={
            isBattleCameraActive
              ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.5 }
          }
          className="pointer-events-none absolute inset-0 z-[70]"
          style={{
            background: isBattleCameraActive
              ? 'radial-gradient(circle at 50% 48%, transparent 28%, rgba(0,0,0,0.72) 68%, rgba(0,0,0,0.96) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.58) 58%, rgba(0,0,0,0.88) 100%)',
          }}
        />

        {/* Clash Impact Light Flash */}
        <AnimatePresence>
          {isClashFlash && (
            <motion.div
              key="clash-impact-flash"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-[85]"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(248,113,113,0.55) 42%, transparent 80%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Critical Hit 1-Frame Deep Crimson Screen Flash */}
        <AnimatePresence>
          {isCritCrimsonFlash && (
            <motion.div
              key="crit-crimson-flash"
              aria-hidden="true"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.04, ease: 'linear' }}
              className="pointer-events-none absolute inset-0 z-[89] bg-red-600/30"
            />
          )}
        </AnimatePresence>

        {/* 1. OPPONENT AREA (TOP) */}
        <section
          aria-label="Opponent Area"
          className="relative z-10 flex flex-col items-center shrink-0"
        >
          {/* Study AI Live Whisper Strip */}
          <div
            role="status"
            className="w-full mb-1 rounded-lg bg-cyan-950/70 border border-cyan-400/35 px-2 py-0.5 flex items-center justify-between gap-2 text-[9px] font-mono text-cyan-200/95 truncate"
            title={currentPrediction.hudWhisper}
          >
            <span className="truncate">{currentPrediction.hudWhisper}</span>
            {studyCounterReason && (
              <span className="text-rose-300 font-bold shrink-0">COUNTER ON</span>
            )}
          </div>

          {/* Opponent Name, Active Arena Stage & HP Bar */}
          <div className="w-full px-1 mb-1">
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/65 truncate">
                {activeArena.name}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {opponentBurnDamage > 0 && (
                  <span className="font-mono text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-400/50 text-orange-200">
                    BURN {opponentBurnDamage}/T
                  </span>
                )}
                {opponentStunnedTurns > 0 && (
                  <span className="font-mono text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-yellow-500/20 border border-yellow-400/50 text-yellow-200">
                    STUNNED
                  </span>
                )}
                {activeMonster && (
                  <span className="font-mono text-[9px] font-black uppercase tracking-wider text-rose-300">
                    PVM · {activeMonster.tier}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="font-crest text-xs min-[390px]:text-sm font-extrabold uppercase tracking-[0.08em] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] truncate">
                {opponent.character.name}
              </span>
              <span className="font-crest italic text-[11px] min-[390px]:text-xs font-extrabold tabular-nums text-sky-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] shrink-0">
                {effectiveOppHpHidden
                  ? '??? / ??? HP'
                  : `${shownOppHp}/${shownOppMaxHp} HP`}
              </span>
            </div>

            <div className="w-full h-2 bg-black/80 border border-white/25 rounded-full overflow-hidden shadow-md">
              {effectiveOppHpHidden ? (
                <motion.div
                  animate={{ opacity: [0.55, 1, 0.55] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-purple-600 via-rose-500 to-amber-400 shadow-[0_0_12px_rgba(244,63,94,0.65)]"
                />
              ) : (
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-600 to-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.6)] transition-all duration-300"
                  style={{ width: `${shownOppHpPct}%` }}
                />
              )}
            </div>
          </div>

          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            {/* Turn Phase Indicator & Back to Dashboard */}
            <div className="pt-0.5 flex flex-col items-start gap-1">
              <button
                type="button"
                onClick={onArenaHubButtonClick}
                className="bg-zinc-900/90 border border-white/25 hover:border-white/50 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white inline-flex items-center gap-1 shadow-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                {battleMode === 'pvm' && !matchResult ? 'Forfeit' : 'Hub'}
              </button>
              <div className="bg-black/88 border border-white/20 rounded-xl px-2 py-1 shadow-lg">
                <span className="block font-crest text-[8px] font-bold tracking-[0.14em] uppercase text-zinc-400 leading-none">
                  PHASE
                </span>
                <span className="mt-0.5 block font-crest text-[11px] font-extrabold tracking-wider uppercase text-white leading-none">
                  {turnBadgeText}
                </span>
                {opponentAction && (
                  <span className="mt-0.5 block font-crest text-[10px] font-extrabold uppercase tracking-wider text-red-400 leading-none">
                    AI: {opponentAction}
                  </span>
                )}
              </div>
            </div>

            {/* Opponent Character Card with Time Dilation Hang, Slam, Crit Shockwave & Hex Shield */}
            <motion.div
              ref={opponentCardBoxRef}
              animate={{
                y:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 36
                      : 70
                    : 0,
                scale:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 1.07
                      : 1.05
                    : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className={`gpu-accelerated relative w-[84px] min-[390px]:w-[96px] sm:w-[104px] z-30 rounded-xl transition-shadow duration-150 ${
                opponentLockedIn
                  ? 'ring-2 ring-red-500 shadow-[0_0_32px_rgba(239,68,68,0.95)]'
                  : ''
              }`}
            >
              <CharacterCard
                character={opponent.character}
                stats={opponent.character.stats}
                isDefeated={oppDefeated}
                overrideHideStats={hideEnemyStats && liveOverride.fakeEnemyStr === null}
                overrideFakeStats={
                  liveOverride.fakeEnemyStr !== null
                    ? { str: liveOverride.fakeEnemyStr }
                    : undefined
                }
              />

              {/* Critical Hit Rapidly Expanding White SVG Shockwave Circle (Scale 0 -> 5) */}
              <AnimatePresence>
                {critShockwaveId !== null && (
                  <motion.svg
                    key={critShockwaveId}
                    viewBox="0 0 120 120"
                    aria-hidden="true"
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: 5, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 z-50 overflow-visible"
                  >
                    <circle
                      cx="60"
                      cy="60"
                      r="36"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="5"
                      style={{
                        filter:
                          'drop-shadow(0 0 14px rgba(255,255,255,0.95)) drop-shadow(0 0 24px rgba(239,68,68,0.8))',
                      }}
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="26"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.7)"
                      strokeWidth="2"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              {/* Opponent Glowing Blue Hexagonal Shield Overlay */}
              <AnimatePresence>
                {showOpponentHexShield && (
                  <motion.svg
                    key="opp-hex-shield"
                    viewBox="0 0 140 180"
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    transition={{ duration: 0.22 }}
                    className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] z-40"
                    style={{
                      filter: 'drop-shadow(0 0 18px rgba(56, 189, 248, 0.85))',
                    }}
                  >
                    <polygon
                      points="70,8 130,44 130,136 70,172 10,136 10,44"
                      fill="rgba(56, 189, 248, 0.18)"
                      stroke="#38bdf8"
                      strokeWidth="3"
                    />
                    <polygon
                      points="70,20 118,50 118,130 70,160 22,130 22,50"
                      fill="none"
                      stroke="#bae6fd"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {opponentPop && (
                  <motion.div
                    key={opponentPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: -40,
                      scale: [0.85, 1.3, 1],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      opponentPop.tone === 'damage'
                        ? 'text-red-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {opponentPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Top Right: Opponent Hand (Card Backs) + Deck Count */}
            <div className="flex flex-col items-end gap-1.5 pt-1">
              <div
                className="flex items-center -space-x-3"
                aria-label={`Opponent hand: ${opponent.handCount} cards`}
              >
                {Array.from({ length: opponent.handCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-7 h-11 rounded-md border border-red-700/80 overflow-hidden bg-cover-hq"
                    style={{
                      backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                      transform: `rotate(${(idx - 1) * 8}deg)`,
                      filter: 'drop-shadow(0 0 8px rgba(220, 38, 38, 0.75))',
                    }}
                  />
                ))}
              </div>

              <div className="bg-black/85 border border-white/20 px-2.5 py-0.5 rounded-full shadow-lg flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-red-400" aria-hidden="true" />
                <span className="font-crest italic text-xs font-extrabold tabular-nums text-white">
                  {opponent.deckCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Inline Turn Status Indicator (Auto Draw Phase Floating Text) */}
        <div className="relative z-40 h-5 flex items-center justify-center shrink-0">
          <AnimatePresence mode="wait">
            {turn === 'DRAW_PHASE' && (
              <motion.div
                key="draw-phase-banner"
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-none inline-flex items-center gap-1.5 font-crest text-xs font-extrabold tracking-[0.24em] uppercase text-cyan-200 drop-shadow-[0_0_16px_rgba(34,211,238,0.9)]"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                DRAW PHASE
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && !opponentLockedIn && (
              <motion.div
                key="thinking-banner"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="bg-black/88 border border-red-600/70 px-3 py-0.5 rounded-md font-crest text-[11px] font-extrabold tracking-[0.16em] uppercase text-red-300"
              >
                OPPONENT IS THINKING...
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && opponentLockedIn && (
              <motion.div
                key="locked-banner"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="bg-red-700 border border-red-300 px-3 py-0.5 rounded-md font-crest text-[11px] font-extrabold tracking-[0.18em] uppercase text-white shadow-[0_0_20px_rgba(239,68,68,0.85)]"
              >
                OPPONENT LOCKED IN
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. TWO CARVED METALLIC SKILL SLOTS WITH GLOWING RUNE TEXTURE */}
        <section
          aria-label="Center Skill Drop Zones"
          className="relative z-20 flex flex-col items-center justify-center gap-1.5 my-0.5 shrink-0"
        >
          {/* TOP SLOT: OPPONENT CARVED SKILL SLOT */}
          <div
            className={`relative w-[166px] h-[58px] min-[390px]:h-[64px] rounded-xl border-2 flex items-center justify-center text-center overflow-hidden transition-all duration-150 ${
              opponentZoneSkill
                ? 'border-red-400/90 bg-gradient-to-b from-red-950/75 via-black/95 to-zinc-950'
                : 'border-red-900/75 bg-gradient-to-b from-zinc-900/80 via-black/95 to-zinc-950'
            }`}
            style={{
              boxShadow: opponentZoneSkill
                ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 18px rgba(220, 38, 38, 0.45), 0 8px 22px rgba(0, 0, 0, 0.9)'
                : 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 2px 6px rgba(0, 0, 0, 0.95), 0 1px 0 rgba(255, 255, 255, 0.14)',
            }}
          >
            {/* Carved Glowing Crimson Rune Texture */}
            <svg
              viewBox="0 0 184 78"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
            >
              <rect
                x="6"
                y="6"
                width="172"
                height="66"
                rx="8"
                fill="none"
                stroke="#dc2626"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                cx="92"
                cy="39"
                r="24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <polygon
                points="92,15 113,39 92,63 71,39"
                fill="none"
                stroke="#f87171"
                strokeWidth="1"
                strokeOpacity="0.55"
              />
            </svg>

            <AnimatePresence mode="wait">
              {opponentZoneSkill ? (
                <motion.div
                  key={opponentZoneSkill.id}
                  initial={{ scale: 0.72, opacity: 0, y: -22 }}
                  animate={{ scale: 0.34, opacity: 1, y: 0 }}
                  exit={{ scale: 0.25, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  style={{
                    filter: 'drop-shadow(0 16px 20px rgba(0, 0, 0, 0.96))',
                  }}
                  className="gpu-accelerated relative z-10 pointer-events-none flex items-center justify-center"
                >
                  <SkillCard
                    skill={opponentZoneSkill}
                    hideEffectText={Boolean(liveOverride.hideCardText)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="opp-zone-label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 px-2 pointer-events-none"
                >
                  <span className="block font-crest text-[10px] font-extrabold tracking-[0.16em] uppercase text-red-300/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    OPPONENT SKILL SLOT
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* BOTTOM SLOT: PLAYER CARVED SKILL SLOT (Tap-to-Return + Rotating SVG Rune Circle) */}
          <div
            ref={playerDropZoneRef}
            role={
              playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult
                ? 'button'
                : undefined
            }
            tabIndex={
              playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult
                ? 0
                : undefined
            }
            aria-label={
              playerZoneSkill
                ? `${playerZoneSkill.name} equipped in skill slot. Tap to return to hand.`
                : 'Your Skill Slot'
            }
            onClick={() => {
              if (playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult) {
                onUnequipSkillToHand();
              }
            }}
            onKeyDown={(e) => {
              if (
                (e.key === 'Enter' || e.key === ' ') &&
                playerZoneSkill &&
                turn === 'PLAYER_TURN' &&
                !matchResult
              ) {
                e.preventDefault();
                onUnequipSkillToHand();
              }
            }}
            className={`relative w-[166px] h-[58px] min-[390px]:h-[64px] rounded-xl border-2 flex items-center justify-center text-center overflow-hidden transition-all duration-150 ${
              isHoveringPlayerZone
                ? 'border-cyan-300 bg-gradient-to-b from-cyan-950/75 via-black/95 to-zinc-950 scale-105'
                : isDraggingSkill
                  ? 'border-cyan-400/90 bg-gradient-to-b from-cyan-950/55 via-black/95 to-zinc-950 scale-[1.02]'
                  : playerZoneSkill
                    ? 'border-cyan-300/95 bg-gradient-to-b from-cyan-950/75 via-black/95 to-zinc-950 cursor-pointer'
                    : 'border-zinc-500/75 bg-gradient-to-b from-zinc-800/45 via-black/95 to-zinc-950'
            }`}
            style={{
              boxShadow: isHoveringPlayerZone
                ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 22px rgba(34, 211, 238, 0.55), 0 0 24px rgba(34, 211, 238, 0.55)'
                : playerZoneSkill
                  ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 24px rgba(34, 211, 238, 0.5), 0 0 20px rgba(34, 211, 238, 0.4)'
                  : 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 2px 6px rgba(0, 0, 0, 0.95), 0 1px 0 rgba(255, 255, 255, 0.16)',
            }}
          >
            {/* Carved Glowing Cyan Rune Texture */}
            <svg
              viewBox="0 0 184 78"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            >
              <rect
                x="6"
                y="6"
                width="172"
                height="66"
                rx="8"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                cx="92"
                cy="39"
                r="24"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <polygon
                points="92,15 113,39 92,63 71,39"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="1"
                strokeOpacity="0.6"
              />
            </svg>

            {/* Skill Activation: Rotating SVG Rune Circle Behind Equipped Card */}
            <AnimatePresence>
              {playerZoneSkill && (
                <motion.svg
                  key={`rune-circle-${playerZoneSkill.id}`}
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
                  animate={{ opacity: 0.95, scale: 1.05, rotate: 360 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{
                    opacity: { duration: 0.25 },
                    scale: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                    rotate: { duration: 7, repeat: Infinity, ease: 'linear' },
                  }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[72px] h-[72px] z-[5]"
                  style={{
                    filter: 'drop-shadow(0 0 12px rgba(34, 211, 238, 0.9))',
                  }}
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="1.6"
                    strokeDasharray="8 4 2 4"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="42"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="60,8 105,86 15,86"
                    fill="none"
                    stroke="#a5f3fc"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                  <polygon
                    points="60,112 15,34 105,34"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                  <circle cx="60" cy="6" r="2.4" fill="#ffffff" />
                  <circle cx="114" cy="60" r="2.4" fill="#ffffff" />
                  <circle cx="60" cy="114" r="2.4" fill="#ffffff" />
                  <circle cx="6" cy="60" r="2.4" fill="#ffffff" />
                </motion.svg>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {playerZoneSkill ? (
                <motion.div
                  key={playerZoneSkill.id}
                  initial={{ scale: 0.78, opacity: 0.6, y: 18 }}
                  animate={{ scale: 0.34, opacity: 1, y: 0 }}
                  exit={{ scale: 0.25, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  style={{
                    filter: 'drop-shadow(0 16px 20px rgba(0, 0, 0, 0.96))',
                  }}
                  className="gpu-accelerated relative z-10 pointer-events-none flex items-center justify-center"
                >
                  <SkillCard skill={playerZoneSkill} />
                </motion.div>
              ) : (
                <motion.div
                  key="player-zone-label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 px-2 pointer-events-none"
                >
                  <span className="block font-crest text-[10px] font-extrabold tracking-[0.16em] uppercase text-cyan-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    YOUR SKILL SLOT
                  </span>
                  <span className="block text-[8px] font-medium text-cyan-100/75 leading-tight mt-0.5">
                    Tap or drag a Skill Card
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 3. PLAYER AREA (BOTTOM) */}
        <section
          aria-label="Player Area"
          className="relative z-20 flex flex-col items-center shrink-0"
        >
          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            {/* Bottom Left: Player HP/Stats + Flat Graveyard Pile on the Table */}
            <div className="flex flex-col gap-1 pb-0.5 items-start">
              <div className="w-full bg-black/85 border border-red-900/60 rounded-xl p-1 shadow-lg">
                <div className="flex items-baseline justify-between gap-1 mb-0.5">
                  <span className="font-crest text-[9px] font-bold tracking-[0.12em] uppercase text-red-300">
                    HP
                  </span>
                  <span className="font-crest italic text-[10px] font-extrabold tabular-nums text-white">
                    {hidePlayerStats
                      ? '???/???'
                      : `${player.character.currentVit}/${player.character.maxVit}`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-zinc-900 border border-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-500 shadow-[0_0_10px_rgba(220,38,38,0.7)] transition-all duration-300"
                    style={{ width: hidePlayerStats ? '100%' : `${playerHpPct}%` }}
                  />
                </div>
              </div>

              <div className="w-full bg-black/85 border border-white/20 rounded-xl grid grid-cols-3 gap-x-1 gap-y-0.5 px-1.5 py-0.5 text-[8px] tabular-nums shadow-lg">
                <span className="text-zinc-400">
                  STR{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.str + (inMatchStatBuffs.str ?? 0)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  AGI{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.agi + (inMatchStatBuffs.agi ?? 0)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  WIS{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.wis + (inMatchStatBuffs.wis ?? 0)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  VIT{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.vit + (inMatchStatBuffs.vit ?? 0)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  CHA{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.cha + (inMatchStatBuffs.cha ?? 0)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  LUK{' '}
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.luk + (inMatchStatBuffs.luk ?? 0)}
                  </strong>
                </span>
              </div>

              {activeSummon && (
                <div className="w-full rounded-lg bg-indigo-950/85 border border-indigo-400/50 px-1.5 py-0.5 text-[8px] font-mono font-bold text-indigo-200 flex items-center justify-between">
                  <span>SUMMON</span>
                  <span>
                    {activeSummon.hp}HP · {activeSummon.dmg}ATK
                  </span>
                </div>
              )}

              {/* Flat Graveyard Pile Lying on Bottom-Left of Arena Table */}
              <div
                style={{ perspective: '500px' }}
                aria-label={`Graveyard: ${player.graveyardCount} cards`}
                className="flex items-center gap-1.5 pt-0.5"
              >
                <motion.div
                  animate={graveyardPulse ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{
                    transform: 'rotateX(60deg)',
                    transformStyle: 'preserve-3d',
                    boxShadow: graveyardPulse
                      ? '0 14px 24px rgba(239, 68, 68, 0.7), inset 0 0 14px rgba(239, 68, 68, 0.55)'
                      : '0 16px 24px rgba(0, 0, 0, 0.95), inset 0 0 12px rgba(0, 0, 0, 0.9)',
                  }}
                  className={`relative w-9 h-12 rounded-md border flex items-center justify-center overflow-hidden ${
                    graveyardPulse
                      ? 'border-red-400 bg-red-950/80'
                      : 'border-red-900/70 bg-zinc-950/90'
                  }`}
                >
                  {player.graveyardCount > 0 ? (
                    <div
                      className="absolute inset-0 opacity-75 bg-cover-hq"
                      style={{
                        backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                      }}
                    />
                  ) : null}
                  <Skull
                    className="relative z-10 w-3.5 h-3.5 text-red-400/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    aria-hidden="true"
                  />
                </motion.div>
                <div className="leading-tight">
                  <span className="block font-crest text-[8px] font-bold tracking-[0.14em] uppercase text-zinc-400">
                    GRAVE
                  </span>
                  <span className="block font-crest italic text-xs font-extrabold tabular-nums text-red-300">
                    {player.graveyardCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Center: Player Character Card (Time Dilation Hang + Slam + Blue Hex Shield) */}
            <motion.div
              ref={playerCardBoxRef}
              animate={{
                y:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? -36
                      : -70
                    : 0,
                scale:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 1.07
                      : 1.05
                    : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className="gpu-accelerated relative w-[84px] min-[390px]:w-[96px] sm:w-[104px] z-30"
            >
              <CharacterCard
                character={player.character}
                stats={player.character.stats}
                isDefeated={playerDefeated}
                overrideHideStats={hidePlayerStats}
              />

              {/* Full Block: Glowing Blue Hexagonal Shield Overlay */}
              <AnimatePresence>
                {showPlayerHexShield && (
                  <motion.svg
                    key="player-hex-shield"
                    viewBox="0 0 140 180"
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.76 }}
                    animate={{
                      opacity: shieldImpactId ? [1, 0.85, 1] : 0.92,
                      scale: shieldImpactId ? [1.08, 0.98, 1] : 1,
                    }}
                    exit={{ opacity: 0, scale: 1.12 }}
                    transition={{ duration: 0.25 }}
                    className="pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-40"
                    style={{
                      filter:
                        'drop-shadow(0 0 20px rgba(56, 189, 248, 0.92)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.55))',
                    }}
                  >
                    <polygon
                      points="70,8 130,44 130,136 70,172 10,136 10,44"
                      fill="rgba(14, 165, 233, 0.22)"
                      stroke="#38bdf8"
                      strokeWidth="3.2"
                    />
                    <polygon
                      points="70,22 118,52 118,128 70,158 22,128 22,52"
                      fill="rgba(186, 230, 253, 0.1)"
                      stroke="#e0f2fe"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                    <line
                      x1="70"
                      y1="8"
                      x2="70"
                      y2="172"
                      stroke="rgba(186, 230, 253, 0.3)"
                      strokeWidth="1"
                    />
                    <line
                      x1="10"
                      y1="44"
                      x2="130"
                      y2="136"
                      stroke="rgba(186, 230, 253, 0.25)"
                      strokeWidth="1"
                    />
                    <line
                      x1="130"
                      y1="44"
                      x2="10"
                      y2="136"
                      stroke="rgba(186, 230, 253, 0.25)"
                      strokeWidth="1"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {playerPop && (
                  <motion.div
                    key={playerPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: -40,
                      scale: [0.85, 1.3, 1],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      playerPop.tone === 'damage'
                        ? 'text-red-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {playerPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Bottom Right: Flat Physical Deck Stack Lying on the Table */}
            <div className="flex flex-col items-end justify-end gap-1.5 pb-0.5 relative">
              {playerZoneSkill && (
                <div className="text-right font-crest text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 mb-1">
                  {playerZoneSkill.effect}
                </div>
              )}

              <div
                style={{ perspective: '500px' }}
                aria-label={`Deck: ${player.deckCount} cards`}
                className="flex items-center gap-2"
              >
                <div className="text-right leading-tight">
                  <span className="block font-crest text-[9px] font-bold tracking-[0.14em] uppercase text-zinc-400">
                    DECK
                  </span>
                  <span className="block font-crest italic text-sm font-extrabold tabular-nums text-sky-300">
                    {player.deckCount}
                  </span>
                </div>

                {/* Tilted 3D Deck Stack Lying Flat on the Ground */}
                <div
                  style={{
                    transform: 'rotateX(60deg)',
                    transformStyle: 'preserve-3d',
                    filter: 'drop-shadow(0 18px 22px rgba(0, 0, 0, 0.96))',
                  }}
                  className="relative w-10 h-12"
                >
                  {player.deckCount > 2 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 translate-y-[4px] rounded-md bg-zinc-900 border border-white/15"
                    />
                  )}
                  {player.deckCount > 1 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 translate-y-[2px] rounded-md bg-zinc-800 border border-white/20"
                    />
                  )}
                  <div
                    className={`relative w-full h-full rounded-md border overflow-hidden transition-all bg-cover-hq ${
                      turn === 'DRAW_PHASE' && player.deckCount > 0
                        ? 'border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.75)]'
                        : 'border-white/30'
                    }`}
                    style={
                      player.deckCount > 0
                        ? {
                            backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                          }
                        : { backgroundColor: 'rgba(10, 10, 12, 0.9)' }
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons Below Player's Card: ATTACK, GUARD, FLEE, LOCK IN (Single Compact Row) */}
          <div className="w-full grid grid-cols-4 gap-1 mt-1 px-0.5">
            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onSelectPlayerAction('ATTACK')}
              title={`Base ATK ${arenaPreview.baseAttack} · Crit ${Math.round(arenaPreview.critChance * 100)}%`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'ATTACK'
                  ? 'bg-red-700 border-red-300 shadow-[0_0_20px_rgba(220,38,38,0.75)]'
                  : 'bg-black/85 border-red-700/80 hover:border-red-500'
              }`}
            >
              <Sword className="w-3 h-3 shrink-0" aria-hidden="true" />
              ATTACK
            </button>

            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onSelectPlayerAction('GUARD')}
              title={`Guard DEF ${arenaPreview.guardArmor} · Reflect ${arenaPreview.guardCounter}`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'GUARD'
                  ? 'bg-sky-700 border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.65)]'
                  : 'bg-black/85 border-sky-600/80 hover:border-sky-400'
              }`}
            >
              <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
              GUARD
            </button>

            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onSelectPlayerAction('FLEE')}
              title={`Escape chance ${liveFleeChancePct}% (AGI / LUK / CHA)`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'FLEE'
                  ? 'bg-fuchsia-700 border-fuchsia-300 shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                  : 'bg-black/85 border-fuchsia-600/75 hover:border-fuchsia-400'
              }`}
            >
              <Wind className="w-3 h-3 shrink-0" aria-hidden="true" />
              FLEE {liveFleeChancePct}%
            </button>

            <button
              type="button"
              disabled={
                turn !== 'PLAYER_TURN' || !playerAction || Boolean(matchResult)
              }
              onClick={onLockIn}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                turn === 'PLAYER_TURN' && playerAction
                  ? 'bg-amber-600 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.65)] hover:bg-amber-500'
                  : 'bg-black/85 border-white/25 text-zinc-400'
              }`}
            >
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              LOCK IN
            </button>
          </div>
        </section>

        {/* FLYING CARD ANIMATIONS: ENERGY PULL DRAW TRAIL & ASH DISINTEGRATION GRAVEYARD */}
        <AnimatePresence>
          {isDrawingCard && (
            <motion.svg
              key="draw-energy-pull-trail"
              viewBox="0 0 404 844"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 w-full h-full z-[86]"
            >
              <motion.path
                d="M 332 560 Q 274 645 202 708"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="10"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.45 }}
                animate={{ pathLength: 1, opacity: [0.45, 0.65, 0] }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{ filter: 'blur(6px)' }}
              />
              <motion.path
                d="M 332 560 Q 274 645 202 708"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="3.2"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  filter: 'drop-shadow(0 0 12px rgba(34, 211, 238, 0.95))',
                }}
              />
            </motion.svg>
          )}

          {isDrawingCard && (
            <motion.div
              key="flying-draw-card"
              initial={{
                x: 122,
                y: 124,
                scaleX: 0.36,
                scaleY: 0.36,
                skewX: 0,
                rotate: 16,
                opacity: 0.95,
              }}
              animate={{
                x: 0,
                y: 248,
                scaleX: [0.36, 0.56, 0.95],
                scaleY: [0.36, 1.28, 0.95],
                skewX: [0, -12, 0],
                rotate: [16, 8, 0],
                opacity: 1,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="gpu-accelerated pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90] w-[108px] h-[152px] rounded-xl border-2 border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.9)] overflow-hidden bg-cover-hq"
              style={{
                backgroundImage: `url(${DARK_CARD_BACK_URL})`,
              }}
            />
          )}

          {graveyardFlyingSkill && (
            <motion.div
              key={`grave-fly-${graveyardFlyingSkill.id}`}
              initial={{ x: 0, y: -10, scale: 0.44, rotate: 0, opacity: 1 }}
              animate={{ x: -124, y: 124, scale: 0.18, rotate: -26, opacity: 0.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.54, ease: [0.22, 1, 0.36, 1] }}
              className="gpu-accelerated pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90]"
            >
              <div className="animate-graveyard-ash">
                <SkillCard skill={graveyardFlyingSkill} interactiveMode="showcase" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4. PLAYER'S HAND (Tap-to-Equip or Drag-to-Slot — Scaled to Fit 1 Screen) */}
        <section
          aria-label="Player Hand"
          className="relative z-50 h-[112px] min-[390px]:h-[130px] pt-0.5 pb-0 flex justify-center items-end pointer-events-none shrink-0"
        >
          <div className="flex items-end justify-center -space-x-6 pointer-events-auto scale-[0.67] min-[390px]:scale-[0.77] origin-bottom">
            {hand.map((skill, idx) => {
              const fan = getFanLayout(idx, hand.length);
              const isPopped = poppedSkillId === skill.id;
              return (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
                  isPopped={isPopped}
                  onCardClick={() => onEquipSkillCard(skill)}
                  onPop={() => onSetPoppedSkillId(skill.id)}
                  onUnpop={() =>
                    onSetPoppedSkillId((prev) =>
                      prev === skill.id ? null : prev
                    )
                  }
                  onDragStartCard={() => onSetIsDraggingSkill(true)}
                  onDragMoveCard={onUpdateHover}
                  onDragEndCard={(point) => onSkillDrop(skill, point)}
                  fanAngle={fan.angle}
                  fanOffsetY={fan.offsetY}
                  zIndex={fan.zIndex}
                />
              );
            })}
          </div>
        </section>

        {/* 5. MASSIVE GLOWING VICTORY / DEFEAT / ESCAPED OVERLAY */}
        <AnimatePresence>
          {pendingJudgment && matchResult === 'VICTORY' && (
            <OrvSystemWindow
              variant="judgment"
              systemTag="<STAR STREAM // VERDICT>"
              title="JUDGMENT OF THE FALLEN"
              requireChoice
              lines={[
                {
                  label: 'DEFEATED',
                  value: `${pendingJudgment.opponent.name} (Lv. ${pendingJudgment.opponent.level})`,
                },
                {
                  label: 'SPOILS',
                  value: `${pendingJudgment.droppedCoins} Dropped Coins`,
                },
                { label: 'ALIGNMENT', value: alignment.title },
              ]}
              actions={[
                {
                  id: 'kill',
                  label: 'EXECUTE',
                  sublabel: '100% Spoils · Shatter NFT',
                  tone: 'danger',
                  onClick: () => onResolveJudgment('kill'),
                },
                {
                  id: 'spare',
                  label: 'SPARE',
                  sublabel: '50% Spoils · +1 Mercy',
                  tone: 'mercy',
                  onClick: () => onResolveJudgment('spare'),
                },
              ]}
            />
          )}

          {matchResult && !pendingJudgment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] bg-black/92 flex items-center justify-center p-6"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full max-w-[320px] max-h-[90dvh] overflow-y-auto no-scrollbar rounded-2xl border-2 bg-[#0c070d] p-6 text-center shadow-2xl ${
                  matchResult === 'VICTORY'
                    ? 'border-sky-400 shadow-[0_0_60px_rgba(56,189,248,0.45)]'
                    : matchResult === 'ESCAPED'
                      ? 'border-fuchsia-400 shadow-[0_0_60px_rgba(217,70,239,0.45)]'
                      : 'border-red-600 shadow-[0_0_60px_rgba(220,38,38,0.5)]'
                }`}
              >
                <h2
                  className={`font-crest italic text-5xl font-extrabold uppercase tracking-[0.14em] leading-none ${
                    matchResult === 'VICTORY'
                      ? 'text-sky-300 drop-shadow-[0_0_24px_rgba(56,189,248,0.9)]'
                      : matchResult === 'ESCAPED'
                        ? 'text-fuchsia-300 drop-shadow-[0_0_24px_rgba(217,70,239,0.9)]'
                        : 'text-red-500 drop-shadow-[0_0_24px_rgba(239,68,68,0.9)]'
                  }`}
                >
                  {matchResult}
                </h2>
                <p className="mt-3 text-xs text-zinc-300 tabular-nums">
                  {matchResult === 'VICTORY'
                    ? `${opponent.character.name} shattered · ${player.character.currentVit}/${player.character.maxVit} HP remaining`
                    : matchResult === 'ESCAPED'
                      ? `Safely disengaged from ${opponent.character.name} (${player.character.currentVit}/${player.character.maxVit} HP)`
                      : `${player.character.name} shattered · Opponent ${
                          oppHpHidden
                            ? '??/??'
                            : `${opponent.character.currentVit}/${opponent.character.maxVit}`
                        } HP`}
                </p>
                {battleRewards && (
                  <p className="mt-2 text-[11px] font-mono text-amber-300 tabular-nums">
                    {battleRewards.netCoins >= 0
                      ? `+${battleRewards.netCoins} Coins (-${battleRewards.taxDeducted} Tax)`
                      : `${battleRewards.netCoins} Coins (Escape Toll)`}{' '}
                    · +{battleRewards.xpAwarded} XP
                  </p>
                )}
                {skillLevelUpCount > 0 && (
                  <p className="mt-1.5 text-[11px] font-bold text-emerald-300">
                    {skillLevelUpCount} Skill Card{skillLevelUpCount > 1 ? 's' : ''}{' '}
                    Auto-Leveled Up!
                  </p>
                )}
                {monsterDropCard && matchResult === 'VICTORY' && (
                  <div className="mt-4 rounded-2xl bg-amber-500/10 border border-amber-400/45 p-3 flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300 mb-2">
                      LUCKY MONSTER SKILL DROP!
                    </span>
                    <div className="scale-90 -my-2">
                      <SkillCard skill={monsterDropCard} interactiveMode="showcase" />
                    </div>
                    <span className="mt-2 text-[10px] text-white/75">
                      Added to your Deck &amp; Skill Vault
                    </span>
                  </div>
                )}
                {earnedStoryGrant && matchResult === 'VICTORY' && (
                  <div className="mt-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/45 p-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-sky-300">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        Story Fragment Earned
                      </span>
                      <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                        {earnedStoryGrant.grant.newCount}/
                        {earnedStoryGrant.grant.requiredCount}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-extrabold text-white">
                      “{earnedStoryGrant.grant.fragmentName}”
                    </p>
                    <p className="mt-0.5 text-[10px] text-white/70 leading-snug">
                      {earnedStoryGrant.grant.reason}
                    </p>
                    <p className="mt-1 text-[10px] text-sky-200/85">
                      Giant Story: {earnedStoryGrant.grant.giantStoryTitle}
                    </p>
                    {earnedStoryGrant.forgedStoryTitle ? (
                      <p className="mt-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                        Giant Story Awakened!
                      </p>
                    ) : (
                      earnedStoryGrant.readyToUnlock && (
                        <button
                          type="button"
                          onClick={() =>
                            onForgeGiantStory(earnedStoryGrant.grant.giantStoryId)
                          }
                          className="mt-2.5 w-full min-h-[34px] rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          Forge Giant Story
                        </button>
                      )
                    )}
                  </div>
                )}
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onPlayAgain}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full border-2 border-white bg-white text-black font-crest text-base font-extrabold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToDashboard}
                    className="w-full min-h-[40px] px-4 py-2 rounded-full bg-zinc-900 border border-white/25 text-white font-crest text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Return to Dashboard
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PVM NO-FREE-EXIT ARENA FORFEIT PENALTY CONFIRMATION */}
        <AnimatePresence>
          {showArenaForfeitConfirm && !matchResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[110] bg-black/92 flex items-center justify-center p-5"
              role="dialog"
              aria-modal="true"
              aria-label="PVM Arena Forfeit Penalty"
            >
              {(() => {
                const arenaPen = computePvmRetreatPenalty(
                  playerCoins,
                  activeMonster?.tier ?? 'Common',
                  'abandon'
                );
                return (
                  <div className="w-full max-w-[320px] rounded-2xl border-2 border-rose-500/75 bg-zinc-950 p-5 text-center shadow-[0_0_50px_rgba(244,63,94,0.45)]">
                    <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-400/50 mx-auto flex items-center justify-center mb-2.5">
                      <AlertTriangle
                        className="w-5 h-5 text-amber-300"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                      Forfeit PVM Battle?
                    </h3>
                    <p className="mt-2 text-xs text-rose-100/90 leading-relaxed">
                      You cannot flee PVM for free. Surrendering now costs{' '}
                      <strong className="text-amber-300">
                        -{arenaPen.coinPenalty} Coins
                      </strong>
                      ,{' '}
                      <strong className="text-rose-300">
                        -{arenaPen.xpPenalty} XP
                      </strong>
                      , and <strong className="text-white">+1 Loss</strong>.
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onSetShowArenaForfeitConfirm(false)}
                        className="w-full min-h-[40px] rounded-full bg-white text-black font-black text-xs uppercase tracking-widest cursor-pointer"
                      >
                        Resume Battle
                      </button>
                      <button
                        type="button"
                        onClick={onConfirmArenaPvmForfeit}
                        className="w-full min-h-[40px] rounded-full bg-rose-600 hover:bg-rose-500 border border-rose-300/60 text-white font-black text-xs uppercase tracking-widest cursor-pointer"
                      >
                        Pay Penalty &amp; Exit
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
