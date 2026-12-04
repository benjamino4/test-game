import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  EyeOff,
  Flame,
  Layers,
  Lock,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Wind,
  Zap,
} from 'lucide-react';
import { ArenaBackdropLayer } from './ArenaBackdropLayer';
import { ArenaVfxCanvas, ArenaVfxCanvasHandle } from './ArenaVfxCanvas';
import { CharacterCard } from './CharacterCard';
import { OrvSystemWindow } from './OrvSystemWindow';
import { SkillCard } from './SkillCard';
import { StigmaIcon } from './StigmaIcon';
import {
  computeCombatStatsPreview,
  computePvmRetreatPenalty,
  getSkillSlotRole,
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
  OpponentStigmaBadge,
  PlayerStats,
  SkillCardData,
  SkillSlotRole,
  SystemOverrideConfig,
  TriggeredStigmaEvent,
  TurnPhase,
} from '../types';

export const DARK_CARD_BACK_URL =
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
  // Combat V3 Dual Slots
  playerEquipCard: SkillCardData | null;
  playerTrapCard: SkillCardData | null;
  opponentEquipCard: SkillCardData | null;
  opponentTrapCard: SkillCardData | null;
  revealOpponentTrap: boolean;
  playerStamina: number;
  playerMaxStamina: number;
  opponentStamina: number;
  opponentMaxStamina: number;
  playerShieldShattered: boolean;
  opponentShieldShattered: boolean;
  equipDrainActive: boolean;
  isHoveringPlayerZone: boolean;
  isDraggingSkill: boolean;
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
  // Stigma System
  opponentStigmaBadges: OpponentStigmaBadge[];
  showPreBattleStigmaWarning: boolean;
  activeStigmaEvent: TriggeredStigmaEvent | null;
  onDismissPreBattleWarning: () => void;
  onDismissStigmaEvent?: () => void;
  // Verdict & Rewards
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
  onUnequipSlot: (role: SkillSlotRole) => void;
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
  const angle = dist * (total > 3 ? 5.5 : 7.5);
  const offsetY = Math.round(Math.abs(dist) * 3.5);
  const zIndex = 10 + Math.round(10 - Math.abs(dist));
  return { angle, offsetY, zIndex };
}

const HexShieldOverlay: React.FC<{
  shattered: boolean;
  impactId: number | null;
  prefix: string;
}> = ({ shattered, impactId, prefix }) => {
  if (shattered) {
    return (
      <div
        key={`${prefix}-shatter`}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3.5 z-40"
      >
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-l">
          <polygon points="70,8 70,92 10,136 10,44" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="3" />
        </svg>
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-r">
          <polygon points="70,92 130,44 130,136 70,172" fill="rgba(244,63,94,0.26)" stroke="#fb7185" strokeWidth="3" />
        </svg>
        <svg viewBox="0 0 140 180" className="absolute inset-0 w-full h-full hex-shield-shatter-t">
          <polygon points="70,8 130,44 70,92 10,44" fill="rgba(186,230,253,0.32)" stroke="#e0f2fe" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  return (
    <motion.svg
      key={`${prefix}-hex-shield`}
      viewBox="0 0 140 180"
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.76 }}
      animate={{
        opacity: impactId ? [1, 0.85, 1] : 0.94,
        scale: impactId ? [1.08, 0.98, 1] : 1,
      }}
      exit={{ opacity: 0, scale: 1.12 }}
      transition={{ duration: 0.24 }}
      className="pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-40"
      style={{
        filter:
          'drop-shadow(0 0 18px rgba(56, 189, 248, 0.9)) drop-shadow(0 0 6px rgba(255, 255, 255, 0.5))',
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
      <line x1="70" y1="8" x2="70" y2="172" stroke="rgba(186, 230, 253, 0.3)" strokeWidth="1" />
      <line x1="10" y1="44" x2="130" y2="136" stroke="rgba(186, 230, 253, 0.25)" strokeWidth="1" />
      <line x1="130" y1="44" x2="10" y2="136" stroke="rgba(186, 230, 253, 0.25)" strokeWidth="1" />
    </motion.svg>
  );
};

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
  playerEquipCard,
  playerTrapCard,
  opponentEquipCard,
  opponentTrapCard,
  revealOpponentTrap,
  playerStamina,
  playerMaxStamina,
  opponentStamina,
  opponentMaxStamina,
  playerShieldShattered,
  opponentShieldShattered,
  equipDrainActive,
  isHoveringPlayerZone,
  isDraggingSkill,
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
  opponentStigmaBadges,
  showPreBattleStigmaWarning,
  activeStigmaEvent,
  onDismissPreBattleWarning,
  onDismissStigmaEvent,
  pendingJudgment,
  alignment,
  battleRewards,
  skillLevelUpCount,
  monsterDropCard,
  earnedStoryGrant,
  showArenaForfeitConfirm,
  playerCoins,
  onArenaHubButtonClick,
  onUnequipSlot,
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
  const shownOppWil = liveOverride.fakeEnemyHp ?? opponent.character.currentWil;
  const shownOppMaxWil = liveOverride.fakeEnemyMaxHp ?? opponent.character.maxWil;
  const shownOppWilPct = Math.max(
    0,
    Math.min(100, Math.round((shownOppWil / Math.max(1, shownOppMaxWil)) * 100))
  );
  const effectiveOppHpHidden =
    (oppHpHidden || hideEnemyStats) &&
    !hasFakeEnemyHp &&
    opponent.character.currentWil > 0;

  const isBattleCameraActive =
    turn === 'OPPONENT_THINKING' || turn === 'RESOLVING';
  const showPlayerHexShield =
    playerAction === 'GUARD' &&
    (turn === 'OPPONENT_THINKING' || turn === 'RESOLVING' || playerShieldShattered);
  const showOpponentHexShield =
    opponentAction === 'GUARD' && (turn === 'RESOLVING' || opponentShieldShattered);

  // Stigma type-specific arena visual classes (compositor-only filters)
  const isCursedStigmaVfx = activeStigmaEvent?.type === 'cursed';
  const isBlessedStigmaVfx = activeStigmaEvent?.type === 'blessed';
  const isLegendaryStigmaVfx = activeStigmaEvent?.type === 'legendary';
  const blessedPlayerAura = isBlessedStigmaVfx && activeStigmaEvent?.owner === 'player';
  const blessedOpponentAura = isBlessedStigmaVfx && activeStigmaEvent?.owner === 'opponent';

  const renderStaminaPips = (current: number, max: number, tone: 'cyan' | 'rose') => (
    <div className="flex items-center gap-0.5" aria-label={`Stamina ${current} of ${max}`}>
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={`w-2 h-2 rounded-sm border ${
            i < current
              ? tone === 'cyan'
                ? 'bg-cyan-300 border-white shadow-[0_0_6px_rgba(34,211,238,0.85)]'
                : 'bg-rose-400 border-rose-200 shadow-[0_0_6px_rgba(244,63,94,0.8)]'
              : 'bg-zinc-900 border-white/20'
          }`}
        />
      ))}
    </div>
  );

  return (
    <div
      style={{ perspective: '1200px' }}
      className="font-ios h-[100dvh] max-h-[100dvh] bg-black text-white flex items-center justify-center sm:py-2 overflow-hidden"
    >
      {/* Hidden SVG Chromatic Aberration Filter */}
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

      {/* Main Arena Stage with Camera Zoom (1.15 / -2deg on Clash), Shake, & Stigma Filters */}
      <motion.div
        ref={arenaPitRef}
        animate={{
          scale: turn === 'RESOLVING' ? 1.15 : isBattleCameraActive ? 1.07 : 1,
          rotateX: isBattleCameraActive ? 4 : 0,
          rotateZ: turn === 'RESOLVING' ? -2 : isBattleCameraActive ? -1 : 0,
          x: isCursedStigmaVfx
            ? [-15, 15, -15, 15, 0]
            : isShaking
              ? [-10, 10, -10, 10, 0]
              : 0,
          y: isShaking ? [3, -4, 3, -3, 0] : 0,
        }}
        transition={{
          scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
          rotateX: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
          rotateZ: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
          x: { duration: 0.36, ease: 'easeOut' },
          y: { duration: 0.36, ease: 'easeOut' },
        }}
        className={`gpu-accelerated w-full max-w-[404px] h-[100dvh] max-h-[100dvh] sm:h-[min(770px,85dvh)] sm:max-h-[770px] sm:rounded-[32px] sm:border sm:border-white/15 bg-black flex flex-col justify-between px-3 pt-1.5 pb-1.5 relative overflow-hidden ${
          isCursedStigmaVfx
            ? 'stigma-cursed-invert'
            : isLegendaryStigmaVfx
              ? 'stigma-legendary-warp'
              : ''
        }`}
        style={{
          transformStyle: 'preserve-3d',
          filter:
            isChromaticAberration || isLegendaryStigmaVfx
              ? 'url(#arena-chromatic-aberration)'
              : undefined,
          boxShadow:
            'inset 0 0 80px rgba(0, 0, 0, 0.92), 0 30px 80px rgba(0, 0, 0, 0.95)',
        }}
      >
        {/* Arena Backdrop (desaturates cleanly during Blessed Stigma) */}
        <div
          className={`pointer-events-none absolute inset-0 ${
            isBlessedStigmaVfx ? 'stigma-blessed-arena-desat' : ''
          }`}
        >
          <ArenaBackdropLayer arena={activeArena} />
        </div>

        {/* Blessed Stigma Golden Shockwave & Falling Gold Particles */}
        <AnimatePresence>
          {isBlessedStigmaVfx && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[72] overflow-hidden flex items-center justify-center"
            >
              <div className="w-40 h-40 rounded-full border-4 border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.9)] stigma-gold-shockwave" />
              {[12, 26, 40, 56, 72, 86].map((leftPct, idx) => (
                <span
                  key={leftPct}
                  className="absolute top-[15%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.95)] stigma-gold-particle"
                  style={{
                    left: `${leftPct}%`,
                    animationDelay: `${idx * 0.16}s`,
                  }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Equip Energy Stream Drain (Equip Slot -> Character Card) */}
        <AnimatePresence>
          {equipDrainActive && playerEquipCard && (
            <motion.svg
              key="equip-energy-stream"
              viewBox="0 0 404 844"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 w-full h-full z-[78]"
            >
              <motion.path
                d="M 122 415 C 148 470, 182 505, 202 556"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="12"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{ filter: 'blur(5px)' }}
              />
              <motion.path
                d="M 122 415 C 148 470, 182 505, 202 556"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
              />
            </motion.svg>
          )}
        </AnimatePresence>

        {/* Arena Status / Trap / Stolen Stamina Toast */}
        <AnimatePresence>
          {arenaStatusNote && (
            <motion.div
              key="arena-status-note"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="pointer-events-none absolute top-2 inset-x-4 z-[93] rounded-full bg-rose-950/95 border border-rose-400/75 px-3 py-1 text-center font-mono text-[10px] font-bold text-rose-100 shadow-xl"
            >
              {arenaStatusNote}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mid-Battle Hidden Scenario Banner */}
        <AnimatePresence>
          {scenarioTriggerBanner && (
            <motion.div
              key={`scenario-banner-${scenarioTriggerBanner.id}`}
              initial={{ opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute top-[32%] inset-x-4 z-[92] rounded-2xl bg-black/95 border-2 border-red-400/80 px-3.5 py-2 text-center shadow-[0_0_32px_rgba(239,68,68,0.55)]"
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

        {/* 60FPS HTML5 Canvas VFX Layer */}
        <ArenaVfxCanvas ref={vfxCanvasRef} />

        {/* Skill Warp Glow */}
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

        {/* Vignette */}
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

        {/* Clash Flash */}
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
        <section aria-label="Opponent Area" className="relative z-10 flex flex-col items-center shrink-0">
          {/* Study AI Whisper Strip */}
          <div
            role="status"
            className="w-full mb-1 rounded-lg bg-cyan-950/75 border border-cyan-400/35 px-2 py-0.5 flex items-center justify-between gap-2 text-[9px] font-mono text-cyan-200/95 truncate"
            title={currentPrediction.hudWhisper}
          >
            <span className="truncate">{currentPrediction.hudWhisper}</span>
            {studyCounterReason && (
              <span className="text-rose-300 font-bold shrink-0">COUNTER ON</span>
            )}
          </div>

          {/* Opponent Name, Arena & WILL Bar */}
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
              <span className="font-crest text-xs min-[390px]:text-sm font-extrabold uppercase tracking-[0.08em] text-white truncate">
                {opponent.character.name}
              </span>
              <span className="font-crest italic text-[11px] min-[390px]:text-xs font-extrabold tabular-nums text-sky-300 shrink-0">
                {effectiveOppHpHidden
                  ? '??? / ??? WIL'
                  : `${shownOppWil}/${shownOppMaxWil} WIL`}
              </span>
            </div>

            <div className="w-full h-2 bg-black/80 border border-white/25 rounded-full overflow-hidden shadow-md">
              {effectiveOppHpHidden ? (
                <motion.div
                  animate={{ opacity: [0.55, 1, 0.55] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-purple-600 via-rose-500 to-amber-400"
                />
              ) : (
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-600 to-sky-400 transition-all duration-300"
                  style={{ width: `${shownOppWilPct}%` }}
                />
              )}
            </div>
          </div>

          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            {/* Top-Left: Hub/Forfeit + Phase + Opponent Stigma Seals */}
            <div className="pt-0.5 flex flex-col items-start gap-1">
              <button
                type="button"
                onClick={onArenaHubButtonClick}
                className="bg-zinc-900 border border-white/25 hover:border-white/50 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white inline-flex items-center gap-1 shadow-lg cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                {battleMode === 'pvm' && !matchResult ? 'Forfeit' : 'Hub'}
              </button>
              <div className="bg-black/90 border border-white/20 rounded-xl px-2 py-1 shadow-lg">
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
              {opponentStigmaBadges.length > 0 && (
                <div className="flex items-center gap-1" title="Opponent Constellation Stigmas">
                  {opponentStigmaBadges.map((b) => (
                    <StigmaIcon key={b.id} iconKey={b.iconKey} type={b.type} size="xs" />
                  ))}
                </div>
              )}
            </div>

            {/* Top-Center: Opponent Contender Card */}
            <motion.div
              ref={opponentCardBoxRef}
              animate={{
                y: turn === 'RESOLVING' ? (isTimeDilation ? 26 : 52) : 0,
                scale: turn === 'RESOLVING' ? 1.05 : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className={`gpu-accelerated relative w-[78px] min-[390px]:w-[90px] sm:w-[98px] z-30 rounded-xl ${
                opponentLockedIn
                  ? 'ring-2 ring-red-500 shadow-[0_0_28px_rgba(239,68,68,0.9)]'
                  : ''
              }`}
            >
              <CharacterCard
                character={opponent.character}
                stats={opponent.character.stats}
                isDefeated={oppDefeated}
                goldenAura={blessedOpponentAura}
                overrideHideStats={hideEnemyStats && liveOverride.fakeEnemyPwr === null}
                overrideFakeStats={
                  liveOverride.fakeEnemyPwr !== null
                    ? { pwr: liveOverride.fakeEnemyPwr }
                    : undefined
                }
              />

              <AnimatePresence>
                {critShockwaveId !== null && (
                  <motion.svg
                    key={critShockwaveId}
                    viewBox="0 0 120 120"
                    aria-hidden="true"
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: 4.5, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 z-50 overflow-visible"
                  >
                    <circle cx="60" cy="60" r="36" fill="none" stroke="#ffffff" strokeWidth="5" />
                  </motion.svg>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {showOpponentHexShield && (
                  <HexShieldOverlay
                    shattered={opponentShieldShattered}
                    impactId={opponentShieldShattered ? Date.now() : null}
                    prefix="opp"
                  />
                )}
              </AnimatePresence>

              <AnimatePresence>
                {opponentPop && (
                  <motion.div
                    key={opponentPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -38, scale: [0.85, 1.25, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-2xl sm:text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      opponentPop.tone === 'damage' ? 'text-red-400' : 'text-sky-300'
                    }`}
                  >
                    {opponentPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Top-Right: Opponent Hand + Deck + Stamina */}
            <div className="flex flex-col items-end gap-1 pt-1">
              <div
                className="flex items-center -space-x-3"
                aria-label={`Opponent hand: ${opponent.handCount} cards`}
              >
                {Array.from({ length: opponent.handCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-6 h-10 rounded-md border border-red-700/80 overflow-hidden bg-cover-hq"
                    style={{
                      backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                      transform: `rotate(${(idx - 1) * 8}deg)`,
                    }}
                  />
                ))}
              </div>

              <div className="bg-black/85 border border-white/20 px-2 py-0.5 rounded-full flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-red-400" aria-hidden="true" />
                <span className="font-crest italic text-xs font-extrabold tabular-nums text-white">
                  {opponent.deckCount}
                </span>
              </div>

              <div className="flex items-center gap-1 bg-black/80 border border-rose-500/35 rounded-full px-1.5 py-0.5">
                <Zap className="w-2.5 h-2.5 text-rose-300" aria-hidden="true" />
                {renderStaminaPips(opponentStamina, opponentMaxStamina, 'rose')}
              </div>
            </div>
          </div>
        </section>

        {/* Inline Turn Status Indicator */}
        <div className="relative z-40 h-4 flex items-center justify-center shrink-0">
          <AnimatePresence mode="wait">
            {turn === 'DRAW_PHASE' && (
              <motion.div
                key="draw-phase-banner"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="pointer-events-none inline-flex items-center gap-1 font-crest text-[11px] font-extrabold tracking-[0.22em] uppercase text-cyan-200"
              >
                <Sparkles className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                AUTO-DRAW
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && !opponentLockedIn && (
              <motion.div
                key="thinking-banner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-black/90 border border-red-600/70 px-2.5 py-0.5 rounded-md font-crest text-[10px] font-extrabold tracking-[0.16em] uppercase text-red-300"
              >
                OPPONENT PREPARING...
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && opponentLockedIn && (
              <motion.div
                key="locked-banner"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-red-700 border border-red-300 px-2.5 py-0.5 rounded-md font-crest text-[10px] font-extrabold tracking-[0.18em] uppercase text-white"
              >
                OPPONENT LOCKED IN
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. DUAL SKILL SLOTS (OPPONENT & PLAYER: VISIBLE EQUIP VS HIDDEN TRAP) */}
        <section
          aria-label="Dual Skill Slots"
          className="relative z-20 w-full flex flex-col items-center justify-center gap-1.5 my-0.5 shrink-0"
        >
          {/* OPPONENT DUAL SLOTS */}
          <div className="w-full max-w-[348px] grid grid-cols-2 gap-1.5">
            {/* Opponent EQUIP Slot (Face-Up Visible) */}
            <div
              className={`relative h-[46px] min-[390px]:h-[50px] rounded-xl border flex items-center justify-center overflow-hidden ${
                opponentEquipCard
                  ? 'border-rose-400/90 bg-rose-950/60'
                  : 'border-rose-900/60 bg-black/80'
              }`}
            >
              {opponentEquipCard ? (
                <div className="scale-[0.26] pointer-events-none flex items-center justify-center">
                  <SkillCard
                    skill={opponentEquipCard}
                    hideEffectText={Boolean(liveOverride.hideCardText)}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-1 text-[9px] font-crest font-bold uppercase tracking-[0.12em] text-rose-300/75">
                  <Flame className="w-3 h-3" aria-hidden="true" />
                  OPP EQUIP
                </div>
              )}
            </div>

            {/* Opponent TRAP Slot (Face-Down Hidden Card Back Until Triggered!) */}
            <div
              className={`relative h-[46px] min-[390px]:h-[50px] rounded-xl border flex items-center justify-center overflow-hidden ${
                opponentTrapCard
                  ? 'border-violet-400/90 bg-violet-950/65'
                  : 'border-violet-900/55 bg-black/80'
              }`}
            >
              {opponentTrapCard ? (
                revealOpponentTrap ? (
                  <div className="scale-[0.26] pointer-events-none flex items-center justify-center">
                    <SkillCard skill={opponentTrapCard} />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2">
                    <div
                      className="w-6 h-9 rounded border border-violet-300/80 bg-cover-hq shadow-md"
                      style={{ backgroundImage: `url(${DARK_CARD_BACK_URL})` }}
                    />
                    <span className="font-crest text-[9px] font-extrabold uppercase tracking-[0.12em] text-violet-200 flex items-center gap-0.5">
                      <EyeOff className="w-2.5 h-2.5" aria-hidden="true" />
                      SET TRAP
                    </span>
                  </div>
                )
              ) : (
                <div className="flex items-center gap-1 text-[9px] font-crest font-bold uppercase tracking-[0.12em] text-violet-300/65">
                  <EyeOff className="w-3 h-3" aria-hidden="true" />
                  OPP TRAP
                </div>
              )}
            </div>
          </div>

          {/* PLAYER DUAL SLOTS (Tap to Return to Hand) */}
          <div
            ref={playerDropZoneRef}
            className="w-full max-w-[348px] grid grid-cols-2 gap-1.5"
          >
            {/* Player EQUIP Slot (Face-Up) */}
            <button
              type="button"
              disabled={!playerEquipCard || turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onUnequipSlot('equip')}
              aria-label={
                playerEquipCard
                  ? `Equipped ${playerEquipCard.name}. Tap to return to hand.`
                  : 'Player Equip Slot (Face-up Buff)'
              }
              className={`relative h-[48px] min-[390px]:h-[54px] rounded-xl border-2 flex items-center justify-center overflow-hidden transition-transform ${
                isHoveringPlayerZone || isDraggingSkill
                  ? 'border-cyan-300 bg-cyan-950/60 scale-[1.02]'
                  : playerEquipCard
                    ? 'border-cyan-300 bg-cyan-950/70 cursor-pointer'
                    : 'border-cyan-800/70 bg-black/85'
              }`}
            >
              {playerEquipCard ? (
                <div className="flex items-center gap-1.5 px-2 min-w-0">
                  <div className="scale-[0.26] -mx-11 pointer-events-none">
                    <SkillCard skill={playerEquipCard} />
                  </div>
                  <div className="min-w-0 text-left">
                    <span className="block text-[8px] font-mono font-bold uppercase text-cyan-300">
                      EQUIP · FACE-UP
                    </span>
                    <span className="block font-crest text-[10px] font-extrabold uppercase text-white truncate max-w-[92px]">
                      {playerEquipCard.name}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center px-1">
                  <span className="block font-crest text-[10px] font-extrabold uppercase tracking-[0.12em] text-cyan-300">
                    EQUIP SLOT
                  </span>
                  <span className="block text-[8px] text-cyan-100/70">
                    Face-Up Buff
                  </span>
                </div>
              )}
            </button>

            {/* Player TRAP Slot (Hidden to Opponent) */}
            <button
              type="button"
              disabled={!playerTrapCard || turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onUnequipSlot('trap')}
              aria-label={
                playerTrapCard
                  ? `Armed Trap ${playerTrapCard.name}. Tap to return to hand.`
                  : 'Player Trap Slot (Hidden Face-down)'
              }
              className={`relative h-[48px] min-[390px]:h-[54px] rounded-xl border-2 flex items-center justify-center overflow-hidden transition-transform ${
                playerTrapCard
                  ? 'border-violet-300 bg-violet-950/75 cursor-pointer'
                  : 'border-violet-800/65 bg-black/85'
              }`}
            >
              {playerTrapCard ? (
                <div className="flex items-center gap-1.5 px-2 min-w-0">
                  <div className="scale-[0.26] -mx-11 pointer-events-none">
                    <SkillCard skill={playerTrapCard} />
                  </div>
                  <div className="min-w-0 text-left">
                    <span className="block text-[8px] font-mono font-bold uppercase text-violet-300">
                      TRAP · HIDDEN
                    </span>
                    <span className="block font-crest text-[10px] font-extrabold uppercase text-white truncate max-w-[92px]">
                      {playerTrapCard.name}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center px-1">
                  <span className="block font-crest text-[10px] font-extrabold uppercase tracking-[0.12em] text-violet-300">
                    TRAP SLOT
                  </span>
                  <span className="block text-[8px] text-violet-100/70">
                    2x vs Attack
                  </span>
                </div>
              )}
            </button>
          </div>
        </section>

        {/* 3. PLAYER AREA (BOTTOM) */}
        <section aria-label="Player Area" className="relative z-20 flex flex-col items-center shrink-0">
          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            {/* Bottom Left: WILL Bar + 4 Psychological Stats + Graveyard */}
            <div className="flex flex-col gap-1 pb-0.5 items-start">
              <div className="w-full bg-black/85 border border-emerald-800/60 rounded-xl p-1 shadow-lg">
                <div className="flex items-baseline justify-between gap-1 mb-0.5">
                  <span className="font-crest text-[9px] font-bold tracking-[0.12em] uppercase text-emerald-300">
                    WILL
                  </span>
                  <span className="font-crest italic text-[10px] font-extrabold tabular-nums text-white">
                    {hidePlayerStats
                      ? '???/???'
                      : `${player.character.currentWil}/${player.character.maxWil}`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-zinc-900 border border-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                    style={{ width: hidePlayerStats ? '100%' : `${playerHpPct}%` }}
                  />
                </div>
              </div>

              <div className="w-full bg-black/85 border border-white/20 rounded-xl grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[9px] tabular-nums shadow-lg">
                <span className="text-rose-300 flex justify-between">
                  PWR
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.pwr + (inMatchStatBuffs.pwr ?? 0)}
                  </strong>
                </span>
                <span className="text-sky-300 flex justify-between">
                  SHD
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.shd + (inMatchStatBuffs.shd ?? 0)}
                  </strong>
                </span>
                <span className="text-violet-300 flex justify-between">
                  GUI
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.gui + (inMatchStatBuffs.gui ?? 0)}
                  </strong>
                </span>
                <span className="text-emerald-300 flex justify-between">
                  WIL
                  <strong className="text-white">
                    {hidePlayerStats
                      ? '???'
                      : player.character.stats.wil + (inMatchStatBuffs.wil ?? 0)}
                  </strong>
                </span>
              </div>

              {activeSummon && (
                <div className="w-full rounded-lg bg-indigo-950/90 border border-indigo-400/50 px-1.5 py-0.5 text-[8px] font-mono font-bold text-indigo-200 flex items-center justify-between">
                  <span>SUMMON</span>
                  <span>
                    {activeSummon.hp}HP · {activeSummon.dmg}ATK
                  </span>
                </div>
              )}

              {/* Graveyard Pile */}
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
                  }}
                  className={`relative w-8 h-11 rounded-md border flex items-center justify-center overflow-hidden ${
                    graveyardPulse
                      ? 'border-red-400 bg-red-950/80'
                      : 'border-red-900/70 bg-zinc-950/90'
                  }`}
                >
                  {player.graveyardCount > 0 && (
                    <div
                      className="absolute inset-0 opacity-75 bg-cover-hq"
                      style={{ backgroundImage: `url(${DARK_CARD_BACK_URL})` }}
                    />
                  )}
                  <Skull className="relative z-10 w-3 h-3 text-red-400/90" aria-hidden="true" />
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

            {/* Bottom Center: Player Contender Card */}
            <motion.div
              ref={playerCardBoxRef}
              animate={{
                y: turn === 'RESOLVING' ? (isTimeDilation ? -26 : -52) : 0,
                scale: turn === 'RESOLVING' ? 1.05 : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className="gpu-accelerated relative w-[78px] min-[390px]:w-[90px] sm:w-[98px] z-30"
            >
              <CharacterCard
                character={player.character}
                stats={player.character.stats}
                isDefeated={playerDefeated}
                goldenAura={blessedPlayerAura}
                overrideHideStats={hidePlayerStats}
              />

              <AnimatePresence>
                {showPlayerHexShield && (
                  <HexShieldOverlay
                    shattered={playerShieldShattered}
                    impactId={shieldImpactId}
                    prefix="player"
                  />
                )}
              </AnimatePresence>

              <AnimatePresence>
                {playerPop && (
                  <motion.div
                    key={playerPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -38, scale: [0.85, 1.25, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-2xl sm:text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      playerPop.tone === 'damage' ? 'text-red-400' : 'text-sky-300'
                    }`}
                  >
                    {playerPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Bottom Right: Stamina Gauge + Physical Deck Stack */}
            <div className="flex flex-col items-end justify-end gap-1.5 pb-0.5 relative">
              <div className="bg-black/85 border border-cyan-400/40 rounded-xl px-2 py-1 flex flex-col items-end gap-0.5">
                <div className="flex items-center gap-1 text-[8px] font-mono font-bold text-cyan-200 uppercase">
                  <Zap className="w-2.5 h-2.5 text-cyan-300" aria-hidden="true" />
                  STM {playerStamina}/{playerMaxStamina}
                </div>
                {renderStaminaPips(playerStamina, playerMaxStamina, 'cyan')}
              </div>

              <div
                style={{ perspective: '500px' }}
                aria-label={`Deck: ${player.deckCount} cards`}
                className="flex items-center gap-1.5"
              >
                <div className="text-right leading-tight">
                  <span className="block font-crest text-[8px] font-bold tracking-[0.14em] uppercase text-zinc-400">
                    DECK
                  </span>
                  <span className="block font-crest italic text-sm font-extrabold tabular-nums text-sky-300">
                    {player.deckCount}
                  </span>
                </div>

                <div
                  style={{
                    transform: 'rotateX(60deg)',
                    transformStyle: 'preserve-3d',
                  }}
                  className="relative w-9 h-11"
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
                    className={`relative w-full h-full rounded-md border overflow-hidden bg-cover-hq ${
                      turn === 'DRAW_PHASE' && player.deckCount > 0
                        ? 'border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.75)]'
                        : 'border-white/30'
                    }`}
                    style={
                      player.deckCount > 0
                        ? { backgroundImage: `url(${DARK_CARD_BACK_URL})` }
                        : { backgroundColor: 'rgba(10, 10, 12, 0.9)' }
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="w-full grid grid-cols-4 gap-1 mt-1 px-0.5">
            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => onSelectPlayerAction('ATTACK')}
              title={`Clash PWR ${arenaPreview.clashPower}`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'ATTACK'
                  ? 'bg-red-700 border-red-300 shadow-[0_0_18px_rgba(220,38,38,0.75)]'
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
              title={`Guard SHD ${arenaPreview.shieldPower} (Recoils if SHD > enemy PWR)`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'GUARD'
                  ? 'bg-sky-700 border-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.65)]'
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
              title={`Escape chance ${liveFleeChancePct}% (governed by GUILE)`}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'FLEE'
                  ? 'bg-fuchsia-700 border-fuchsia-300 shadow-[0_0_18px_rgba(217,70,239,0.65)]'
                  : 'bg-black/85 border-fuchsia-600/75 hover:border-fuchsia-400'
              }`}
            >
              <Wind className="w-3 h-3 shrink-0" aria-hidden="true" />
              FLEE {liveFleeChancePct}%
            </button>

            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || !playerAction || Boolean(matchResult)}
              onClick={onLockIn}
              className={`min-h-[34px] px-1 py-1 rounded-xl border-2 font-crest text-[10px] min-[390px]:text-[11px] font-extrabold tracking-[0.06em] uppercase text-white inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                turn === 'PLAYER_TURN' && playerAction
                  ? 'bg-amber-600 border-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.65)] hover:bg-amber-500'
                  : 'bg-black/85 border-white/25 text-zinc-400'
              }`}
            >
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              LOCK IN
            </button>
          </div>
        </section>

        {/* FLYING CARD ANIMATIONS: AUTO-DRAW & GRAVEYARD ASH DISINTEGRATION */}
        <AnimatePresence>
          {isDrawingCard && (
            <motion.div
              key="flying-draw-card"
              initial={{ x: 118, y: 118, scale: 0.36, rotate: 16, opacity: 0.95 }}
              animate={{ x: 0, y: 242, scale: 0.9, rotate: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="gpu-accelerated pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90] w-[104px] h-[146px] rounded-xl border-2 border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.85)] overflow-hidden bg-cover-hq"
              style={{ backgroundImage: `url(${DARK_CARD_BACK_URL})` }}
            />
          )}

          {graveyardFlyingSkill && (
            <motion.div
              key={`grave-fly-${graveyardFlyingSkill.id}`}
              initial={{ x: -34, y: -12, scale: 0.42, rotate: 0, opacity: 1 }}
              animate={{ x: -124, y: 124, scale: 0.16, rotate: -26, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
              className="gpu-accelerated pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90]"
            >
              <div className="animate-graveyard-ash">
                <SkillCard skill={graveyardFlyingSkill} interactiveMode="showcase" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4. PLAYER'S HAND (Tap-to-Equip into EQUIP or TRAP Slot) */}
        <section
          aria-label="Player Hand"
          className="relative z-50 h-[106px] min-[390px]:h-[124px] pt-0.5 pb-0 flex justify-center items-end pointer-events-none shrink-0"
        >
          <div className="flex items-end justify-center -space-x-6 pointer-events-auto scale-[0.65] min-[390px]:scale-[0.75] origin-bottom">
            {hand.map((skill, idx) => {
              const fan = getFanLayout(idx, hand.length);
              const isPopped = poppedSkillId === skill.id;
              const role = getSkillSlotRole(skill);
              const cardCost = Math.max(1, skill.cost ?? 1);
              const affordable = cardCost <= playerStamina;
              return (
                <div key={skill.id} className="relative">
                  <span
                    className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-[95] px-1.5 py-0.5 rounded text-[9px] font-mono font-black uppercase border whitespace-nowrap shadow-md ${
                      role === 'trap'
                        ? 'bg-violet-950 text-violet-200 border-violet-400/70'
                        : 'bg-cyan-950 text-cyan-200 border-cyan-400/70'
                    }`}
                  >
                    {role === 'trap' ? 'TRAP' : 'EQUIP'} · {cardCost}⚡
                  </span>
                  <SkillCard
                    skill={skill}
                    disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult) || !affordable}
                    isPopped={isPopped}
                    onCardClick={() => onEquipSkillCard(skill)}
                    onPop={() => onSetPoppedSkillId(skill.id)}
                    onUnpop={() =>
                      onSetPoppedSkillId((prev) => (prev === skill.id ? null : prev))
                    }
                    onDragStartCard={() => onSetIsDraggingSkill(true)}
                    onDragMoveCard={onUpdateHover}
                    onDragEndCard={(point) => onSkillDrop(skill, point)}
                    fanAngle={fan.angle}
                    fanOffsetY={fan.offsetY}
                    zIndex={fan.zIndex}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* PRE-BATTLE STIGMA WARNING (Opponent Stigma Icons ONLY — No Descriptions!) */}
        <AnimatePresence>
          {showPreBattleStigmaWarning && opponentStigmaBadges.length > 0 && !matchResult && (
            <OrvSystemWindow
              variant="cyan"
              systemTag="<STAR STREAM // STIGMA SCAN>"
              title="SYSTEM WARNING"
              lines={[
                {
                  value:
                    "[SYSTEM WARNING]: Your opponent is protected by a Constellation's Stigma.",
                },
                {
                  label: 'CONCEALMENT',
                  value:
                    'Trigger conditions and hidden passive effects remain sealed until activation.',
                },
              ]}
              stigmaBadges={opponentStigmaBadges}
              buttonLabel="ENGAGE CLASH"
              onAccept={onDismissPreBattleWarning}
              onClose={onDismissPreBattleWarning}
            />
          )}
        </AnimatePresence>

        {/* MID-COMBAT TYPE-SPECIFIC STIGMA ACTIVATION WINDOW */}
        <AnimatePresence>
          {activeStigmaEvent && (
            <OrvSystemWindow
              variant={
                activeStigmaEvent.type === 'cursed'
                  ? 'cursed-stigma'
                  : activeStigmaEvent.type === 'blessed'
                    ? 'blessed-stigma'
                    : 'legendary-stigma'
              }
              systemTag={`<STIGMA MANIFESTATION // ${activeStigmaEvent.type.toUpperCase()}>`}
              title={activeStigmaEvent.headline}
              lines={[
                { label: 'CONSTELLATION', value: activeStigmaEvent.constellationTitle },
                { label: 'STIGMA', value: activeStigmaEvent.name },
                { label: 'EFFECT', value: activeStigmaEvent.effectSummary },
              ]}
              buttonLabel="PROCEED"
              onAccept={onDismissStigmaEvent}
              onClose={onDismissStigmaEvent}
            />
          )}
        </AnimatePresence>

        {/* 5. VERDICT & VICTORY / DEFEAT / ESCAPED OVERLAYS */}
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
                      ? 'text-sky-300'
                      : matchResult === 'ESCAPED'
                        ? 'text-fuchsia-300'
                        : 'text-red-500'
                  }`}
                >
                  {matchResult}
                </h2>
                <p className="mt-3 text-xs text-zinc-300 tabular-nums">
                  {matchResult === 'VICTORY'
                    ? `${opponent.character.name} shattered · ${player.character.currentWil}/${player.character.maxWil} WIL remaining`
                    : matchResult === 'ESCAPED'
                      ? `Safely disengaged from ${opponent.character.name} (${player.character.currentWil}/${player.character.maxWil} WIL)`
                      : `${player.character.name} shattered · Opponent ${
                          oppHpHidden
                            ? '??/??'
                            : `${opponent.character.currentWil}/${opponent.character.maxWil}`
                        } WIL`}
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
                    {skillLevelUpCount} Skill Card{skillLevelUpCount > 1 ? 's' : ''} Auto-Leveled Up!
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
                        {earnedStoryGrant.grant.newCount}/{earnedStoryGrant.grant.requiredCount}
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
                          onClick={() => onForgeGiantStory(earnedStoryGrant.grant.giantStoryId)}
                          className="mt-2.5 w-full min-h-[34px] rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full border-2 border-white bg-white text-black font-crest text-base font-extrabold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-zinc-200 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToDashboard}
                    className="w-full min-h-[40px] px-4 py-2 rounded-full bg-zinc-900 border border-white/25 text-white font-crest text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Return to Dashboard
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PVM FORFEIT CONFIRMATION */}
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
                      <AlertTriangle className="w-5 h-5 text-amber-300" aria-hidden="true" />
                    </div>
                    <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                      Forfeit PVM Battle?
                    </h3>
                    <p className="mt-2 text-xs text-rose-100/90 leading-relaxed">
                      You cannot flee PVM for free. Surrendering now costs{' '}
                      <strong className="text-amber-300">-{arenaPen.coinPenalty} Coins</strong>,{' '}
                      <strong className="text-rose-300">-{arenaPen.xpPenalty} XP</strong>, and{' '}
                      <strong className="text-white">+1 Loss</strong>.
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
