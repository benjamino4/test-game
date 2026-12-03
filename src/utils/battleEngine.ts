import {
  CombatAction,
  GameEngineConfig,
  GameUiConfig,
  PlayerStats,
  SkillCardData,
  SystemOverrideConfig,
} from '../types';
import { executeCardScript } from './scriptEngine';

export const DEFAULT_SYSTEM_OVERRIDE: SystemOverrideConfig = {
  playerHitRate: 100,
  critChancePct: null,
  critMultiplier: 1.5,
  dodgeChancePct: null,
  riggedRngEnabled: false,
  forcedNextCardName: null,
  forcedNextCrit: false,
  hideStatsMode: 'None',
  hideCardText: false,
  fakeEnemyHp: null,
  fakeEnemyMaxHp: null,
  fakeEnemyStr: null,
  coinMultiplier: 1,
  xpMultiplier: 1,
  taxRatePct: 5,
  monsterAggressionLevel: 5,
  monsterSkillUsageRate: 75,
};

export function mergeSystemOverride(
  partial?: Partial<SystemOverrideConfig> | null
): SystemOverrideConfig {
  if (!partial) return { ...DEFAULT_SYSTEM_OVERRIDE };
  return {
    ...DEFAULT_SYSTEM_OVERRIDE,
    ...partial,
    playerHitRate:
      typeof partial.playerHitRate === 'number' && Number.isFinite(partial.playerHitRate)
        ? Math.max(0, Math.min(100, partial.playerHitRate))
        : DEFAULT_SYSTEM_OVERRIDE.playerHitRate,
    critChancePct:
      partial.critChancePct === null || partial.critChancePct === undefined
        ? null
        : Math.max(0, Math.min(100, Number(partial.critChancePct) || 0)),
    critMultiplier:
      typeof partial.critMultiplier === 'number' && Number.isFinite(partial.critMultiplier)
        ? Math.max(1, Math.min(10, partial.critMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.critMultiplier,
    dodgeChancePct:
      partial.dodgeChancePct === null || partial.dodgeChancePct === undefined
        ? null
        : Math.max(0, Math.min(100, Number(partial.dodgeChancePct) || 0)),
    riggedRngEnabled: Boolean(partial.riggedRngEnabled),
    forcedNextCardName:
      typeof partial.forcedNextCardName === 'string' && partial.forcedNextCardName.trim()
        ? partial.forcedNextCardName.trim()
        : null,
    forcedNextCrit: Boolean(partial.forcedNextCrit),
    hideStatsMode:
      partial.hideStatsMode === 'All' ||
      partial.hideStatsMode === 'Enemy Only' ||
      partial.hideStatsMode === 'Player Only'
        ? partial.hideStatsMode
        : 'None',
    hideCardText: Boolean(partial.hideCardText),
    fakeEnemyHp:
      typeof partial.fakeEnemyHp === 'number' && Number.isFinite(partial.fakeEnemyHp)
        ? Math.max(0, Math.round(partial.fakeEnemyHp))
        : null,
    fakeEnemyMaxHp:
      typeof partial.fakeEnemyMaxHp === 'number' && Number.isFinite(partial.fakeEnemyMaxHp)
        ? Math.max(1, Math.round(partial.fakeEnemyMaxHp))
        : null,
    fakeEnemyStr:
      typeof partial.fakeEnemyStr === 'number' && Number.isFinite(partial.fakeEnemyStr)
        ? Math.max(0, Math.round(partial.fakeEnemyStr))
        : null,
    coinMultiplier:
      typeof partial.coinMultiplier === 'number' && Number.isFinite(partial.coinMultiplier)
        ? Math.max(0, Math.min(10, partial.coinMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.coinMultiplier,
    xpMultiplier:
      typeof partial.xpMultiplier === 'number' && Number.isFinite(partial.xpMultiplier)
        ? Math.max(0, Math.min(10, partial.xpMultiplier))
        : DEFAULT_SYSTEM_OVERRIDE.xpMultiplier,
    taxRatePct:
      typeof partial.taxRatePct === 'number' && Number.isFinite(partial.taxRatePct)
        ? Math.max(0, Math.min(100, partial.taxRatePct))
        : DEFAULT_SYSTEM_OVERRIDE.taxRatePct,
    monsterAggressionLevel:
      typeof partial.monsterAggressionLevel === 'number' &&
      Number.isFinite(partial.monsterAggressionLevel)
        ? Math.max(0, Math.min(10, Math.round(partial.monsterAggressionLevel)))
        : DEFAULT_SYSTEM_OVERRIDE.monsterAggressionLevel,
    monsterSkillUsageRate:
      typeof partial.monsterSkillUsageRate === 'number' &&
      Number.isFinite(partial.monsterSkillUsageRate)
        ? Math.max(0, Math.min(100, Math.round(partial.monsterSkillUsageRate)))
        : DEFAULT_SYSTEM_OVERRIDE.monsterSkillUsageRate,
  };
}

export const DEFAULT_ENGINE_CONFIG: GameEngineConfig = {
  baseHp: 0,
  hpPerVit: 1,
  strAttackFactor: 0.14,
  agiSwiftAttackFactor: 0.06,
  agiDodgePerPoint: 0.008,
  wisSkillPotencyPerPoint: 0.025,
  vitGuardArmorFactor: 0.12,
  chaGuardFactor: 0.1,
  chaCounterFactor: 0.08,
  lukCritPerPoint: 0.012,
  lukCritMultiplier: 1.5,
  fleeBaseChance: 0.32,
  fleeAgiFactor: 0.022,
  fleeLukFactor: 0.012,
  fleeChaFactor: 0.01,
  xpPerLevel: 100,
  statPointsPerLevel: 5,
  skillXpPerUse: 35,
  skillXpPerBattle: 25,
  skillXpPerLevel: 100,
  marketFeeRate: 0.05,
  coinRewardMultiplier: 1,
  xpRewardMultiplier: 1,
  customStatPool: 78,
};

export const DEFAULT_UI_CONFIG: GameUiConfig = {
  appTitle: 'THE TIDE',
  primaryAccent: '#38bdf8',
  themePreset: 'abyss',
  cardGlowIntensity: 1,
  activeEventBanner: '',
  findMatchLabel: 'FIND MATCH',
  pvmHuntLabel: 'PVM HUNT',
  globalArenaOverrideId: null,
};

export function mergeEngineConfig(
  partial?: Partial<GameEngineConfig> | null
): GameEngineConfig {
  if (!partial) return DEFAULT_ENGINE_CONFIG;
  return {
    ...DEFAULT_ENGINE_CONFIG,
    ...Object.fromEntries(
      Object.entries(partial).filter(
        ([, v]) => typeof v === 'number' && Number.isFinite(v)
      )
    ),
  } as GameEngineConfig;
}

export function computeMaxHp(
  vit: number,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): number {
  const safeVit = Number.isFinite(vit) ? Math.max(0, Math.round(vit)) : 10;
  return Math.max(
    1,
    Math.round(engineConfig.baseHp + safeVit * engineConfig.hpPerVit)
  );
}

function getCombatScaleRatio(engine: GameEngineConfig): number {
  const refMaxHp = Math.max(10, engine.baseHp + 10 * engine.hpPerVit);
  return Math.min(2, Math.max(0.24, refMaxHp / 40));
}

export function computePvmRetreatPenalty(
  currentCoins: number,
  monsterTier: string = 'Common',
  kind: 'abandon' | 'flee' = 'abandon'
): { coinPenalty: number; xpPenalty: number; hpPenaltyPct: number } {
  const tierFactor =
    monsterTier === 'Mythic' || monsterTier === 'Boss'
      ? 1.8
      : monsterTier === 'Legendary'
        ? 1.5
        : monsterTier === 'Epic' || monsterTier === 'Elite'
          ? 1.25
          : monsterTier === 'Rare'
            ? 1.1
            : 1;
  const baseToll = kind === 'abandon' ? 120 : 75;
  const rawToll = Math.round(baseToll * tierFactor);
  const safeCoins = Math.max(0, Math.round(currentCoins));
  const coinPenalty = Math.min(safeCoins, rawToll);
  const xpPenalty = kind === 'abandon' ? 20 : 10;
  const hpPenaltyPct = kind === 'abandon' ? 0.2 : 0.1;
  return { coinPenalty, xpPenalty, hpPenaltyPct };
}

export interface CombatStatsPreview {
  maxHp: number;
  baseAttack: number;
  guardArmor: number;
  guardCounter: number;
  dodgeChance: number;
  critChance: number;
  skillPotencyPct: number;
  fleeChance: number;
}

export function computeCombatStatsPreview(
  stats: PlayerStats,
  engine: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): CombatStatsPreview {
  const maxHp = computeMaxHp(stats.vit, engine);
  const baseAttack = Math.max(
    1,
    Math.round(
      stats.str * engine.strAttackFactor + stats.agi * engine.agiSwiftAttackFactor
    )
  );
  const guardArmor = Math.max(
    1,
    Math.round(
      stats.vit * engine.vitGuardArmorFactor + stats.cha * engine.chaGuardFactor
    )
  );
  const guardCounter = Math.max(0, Math.round(stats.cha * engine.chaCounterFactor));
  const dodgeChance = Math.min(
    0.45,
    Math.max(0.03, stats.agi * engine.agiDodgePerPoint)
  );
  const critChance = Math.min(
    0.65,
    Math.max(0.05, stats.luk * engine.lukCritPerPoint)
  );
  const skillPotencyPct = Math.round(
    stats.wis * engine.wisSkillPotencyPerPoint * 100
  );
  const fleeChance = Math.min(
    0.92,
    Math.max(
      0.15,
      engine.fleeBaseChance +
        stats.agi * engine.fleeAgiFactor +
        stats.luk * engine.fleeLukFactor +
        stats.cha * engine.fleeChaFactor
    )
  );

  return {
    maxHp,
    baseAttack,
    guardArmor,
    guardCounter,
    dodgeChance,
    critChance,
    skillPotencyPct,
    fleeChance,
  };
}

export function computeFleeSuccessChance(
  playerStats: PlayerStats,
  opponentStats: PlayerStats,
  engine: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): number {
  const raw =
    engine.fleeBaseChance +
    (playerStats.agi - opponentStats.agi * 0.45) * engine.fleeAgiFactor +
    playerStats.luk * engine.fleeLukFactor +
    playerStats.cha * engine.fleeChaFactor;
  return Math.min(0.92, Math.max(0.15, Number(raw.toFixed(4))));
}

function getAmplifiedSkillAttackBonus(
  skill: SkillCardData | null,
  stats: PlayerStats,
  engine: GameEngineConfig
): number {
  if (!skill) return 0;
  if (skill.scriptLogic && !skill.bonusDamage && !skill.summonDamage) {
    return 0;
  }
  const wisMult = 1 + stats.wis * engine.wisSkillPotencyPerPoint;
  const scale = getCombatScaleRatio(engine);
  const summonAttack =
    skill.forgeType === 'SUMMON' || (skill.summonDamage ?? 0) > 0
      ? Math.round((skill.summonDamage ?? 0) * 0.65)
      : 0;
  if (skill.isCursed) {
    return Math.max(
      1,
      Math.round(((skill.bonusDamage ?? 0) + summonAttack) * scale * wisMult)
    );
  }
  if (skill.type === 'attack') {
    return Math.max(
      1,
      Math.round(((skill.bonusDamage ?? 5) + summonAttack) * scale * wisMult)
    );
  }
  if (skill.type === 'utility') {
    return Math.max(
      1,
      Math.round(((skill.bonusDamage ?? 4) + summonAttack) * scale * wisMult)
    );
  }
  return summonAttack > 0
    ? Math.max(1, Math.round(summonAttack * scale * wisMult))
    : 0;
}

function getAmplifiedSkillGuardBonus(
  skill: SkillCardData | null,
  stats: PlayerStats,
  engine: GameEngineConfig
): number {
  if (!skill) return 0;
  const wisMult = 1 + stats.wis * engine.wisSkillPotencyPerPoint;
  const scale = getCombatScaleRatio(engine);
  const summonWard =
    (skill.summonHp ?? 0) > 0 ? Math.round((skill.summonHp ?? 0) * 0.45) : 0;
  if (skill.isCursed && (skill.bonusBlock ?? 0) > 0) {
    return Math.max(
      1,
      Math.round(((skill.bonusBlock ?? 0) + summonWard) * scale * wisMult)
    );
  }
  if (skill.type === 'guard') {
    return Math.max(
      1,
      Math.round(((skill.bonusBlock ?? 6) + summonWard) * scale * wisMult)
    );
  }
  return summonWard > 0 ? Math.max(1, Math.round(summonWard * scale * wisMult)) : 0;
}

export interface CombatTurnInput {
  playerAction: CombatAction;
  opponentAction: 'ATTACK' | 'GUARD';
  playerStats: PlayerStats;
  opponentStats: PlayerStats;
  playerSkill: SkillCardData | null;
  opponentSkill: SkillCardData | null;
  playerCurrentHp: number;
  playerMaxHp: number;
  opponentCurrentHp: number;
  opponentMaxHp: number;
  engineConfig?: GameEngineConfig;
  systemOverride?: Partial<SystemOverrideConfig> | null;
  opponentStunned?: boolean;
  scenarioDamageMultiplier?: number;
  rng?: () => number;
}

export interface CombatTurnResult {
  fled: boolean;
  fleeChance: number;
  dmgToOpponent: number;
  dmgToPlayer: number;
  playerCrit: boolean;
  opponentCrit: boolean;
  playerDodged: boolean;
  opponentDodged: boolean;
  playerMissed: boolean;
  playerHealed: number;
  opponentHealed: number;
  cursedRecoilDamage: number;
  cursedSummary: string | null;
  reflectedDamage: number;
  drawCardsCount: number;
  opponentDiscardCount: number;
  burnAppliedToOpponent: number;
  stunAppliedToOpponent: boolean;
  summonSpawned: { hp: number; dmg: number } | null;
  playerStatBuffs: Partial<PlayerStats>;
  scriptNotes: string[];
  nextPlayerHp: number;
  nextOpponentHp: number;
  playerPopText: string;
  playerPopTone: 'damage' | 'block';
  opponentPopText: string;
  opponentPopTone: 'damage' | 'block';
}

export function resolveCombatTurn(input: CombatTurnInput): CombatTurnResult {
  const engine = input.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const override = mergeSystemOverride(input.systemOverride);
  const rng = input.rng ?? Math.random;
  const scenarioMult =
    typeof input.scenarioDamageMultiplier === 'number' &&
    Number.isFinite(input.scenarioDamageMultiplier)
      ? Math.max(0.5, Math.min(2.5, input.scenarioDamageMultiplier))
      : 1;

  const playerScript = input.playerSkill?.scriptLogic
    ? executeCardScript(input.playerSkill.scriptLogic, {
        selfHp: input.playerCurrentHp,
        selfMaxHp: input.playerMaxHp,
        enemyHp: input.opponentCurrentHp,
        enemyMaxHp: input.opponentMaxHp,
      })
    : null;

  const opponentScript =
    !input.opponentStunned && input.opponentSkill?.scriptLogic
      ? executeCardScript(input.opponentSkill.scriptLogic, {
          selfHp: input.opponentCurrentHp,
          selfMaxHp: input.opponentMaxHp,
          enemyHp: input.playerCurrentHp,
          enemyMaxHp: input.playerMaxHp,
        })
      : null;

  const effectivePlayerStats: PlayerStats = {
    ...input.playerStats,
    str: input.playerStats.str + (playerScript?.statBuffs.str ?? 0),
    agi: input.playerStats.agi + (playerScript?.statBuffs.agi ?? 0),
    wis: input.playerStats.wis + (playerScript?.statBuffs.wis ?? 0),
    vit: input.playerStats.vit + (playerScript?.statBuffs.vit ?? 0),
  };

  const pPreview = computeCombatStatsPreview(effectivePlayerStats, engine);
  const oPreview = computeCombatStatsPreview(input.opponentStats, engine);

  const effectivePlayerCritChance =
    override.critChancePct !== null
      ? Math.max(0, Math.min(1, override.critChancePct / 100))
      : pPreview.critChance;
  const effectivePlayerDodgeChance =
    override.dodgeChancePct !== null
      ? Math.max(0, Math.min(1, override.dodgeChancePct / 100))
      : pPreview.dodgeChance;
  const effectiveCritMult =
    override.critMultiplier !== DEFAULT_SYSTEM_OVERRIDE.critMultiplier
      ? override.critMultiplier
      : engine.lukCritMultiplier;

  const pAtkSkillBonus = getAmplifiedSkillAttackBonus(
    input.playerSkill,
    effectivePlayerStats,
    engine
  );
  const pGuardSkillBonus = getAmplifiedSkillGuardBonus(
    input.playerSkill,
    effectivePlayerStats,
    engine
  );
  const oAtkSkillBonus = getAmplifiedSkillAttackBonus(
    input.opponentSkill,
    input.opponentStats,
    engine
  );
  const oGuardSkillBonus = getAmplifiedSkillGuardBonus(
    input.opponentSkill,
    input.opponentStats,
    engine
  );

  const vitDefRatio = 0.04 * (getCombatScaleRatio(engine) / 0.25);
  const playerRawAttack = Math.max(
    1,
    Math.round(
      (pPreview.baseAttack +
        pAtkSkillBonus -
        input.opponentStats.vit * vitDefRatio) *
        scenarioMult
    )
  );
  const oppRawAttack = Math.max(
    1,
    Math.round(
      (oPreview.baseAttack +
        oAtkSkillBonus -
        effectivePlayerStats.vit * vitDefRatio) *
        scenarioMult
    )
  );

  // Cursed Card Unique Effects + Recoil Penalties (WIS cushions self-recoil)
  let cursedRecoilDamage = 0;
  let cursedSummary: string | null = null;
  let cursedPierceAllGuard = Boolean(input.playerSkill?.bypassGuard);
  let cursedLifestealRatio = 0;
  let cursedReflectRatio = 0;
  let cursedForcedCritMult: number | null = null;
  let cursedVulnerabilityMult = 1;

  if (input.playerSkill?.isCursed) {
    const wisCushion = effectivePlayerStats.wis * 0.04;
    const minRecoil = Math.max(1, Math.round(input.playerMaxHp * 0.1));
    switch (input.playerSkill.curseEffectId) {
      case 'blood_pact':
        cursedPierceAllGuard = true;
        cursedRecoilDamage = Math.max(
          minRecoil,
          Math.round(input.playerMaxHp * 0.18 - wisCushion)
        );
        cursedSummary = `Crimson Pact pierced defenses (-${cursedRecoilDamage} HP recoil)`;
        break;
      case 'abyssal_reflect':
        cursedReflectRatio = 0.65;
        cursedRecoilDamage = Math.max(
          1,
          Math.round(input.playerMaxHp * 0.12 - wisCushion * 0.5)
        );
        cursedSummary = `Abyssal Mirror reflected strike (-${cursedRecoilDamage} HP bleed)`;
        break;
      case 'soul_siphon':
        cursedLifestealRatio = 0.55;
        cursedRecoilDamage = Math.max(
          1,
          Math.round(input.playerMaxHp * 0.12 - wisCushion * 0.6)
        );
        cursedSummary = `Soul Siphon drained target (-${cursedRecoilDamage} HP cost)`;
        break;
      case 'void_gamble':
        cursedForcedCritMult = Math.max(effectiveCritMult, 2.15);
        cursedVulnerabilityMult = 1.45;
        cursedRecoilDamage = Math.max(
          1,
          Math.round(input.playerMaxHp * 0.1 - wisCushion * 0.4)
        );
        cursedSummary = `Void Gamble surged Crit (-${cursedRecoilDamage} HP burn)`;
        break;
      default:
        cursedRecoilDamage = Math.max(1, Math.round(input.playerMaxHp * 0.12));
        cursedSummary = `Curse backlash (-${cursedRecoilDamage} HP)`;
        break;
    }
  }

  // Handle FLEE Action
  const fleeChance = computeFleeSuccessChance(
    effectivePlayerStats,
    input.opponentStats,
    engine
  );
  if (input.playerAction === 'FLEE') {
    const fleeRoll = rng();
    const fled = fleeRoll <= fleeChance;
    if (fled) {
      const hpAfterRecoil = Math.max(
        1,
        input.playerCurrentHp - cursedRecoilDamage
      );
      return {
        fled: true,
        fleeChance,
        dmgToOpponent: 0,
        dmgToPlayer: cursedRecoilDamage,
        playerCrit: false,
        opponentCrit: false,
        playerDodged: false,
        opponentDodged: false,
        playerMissed: false,
        playerHealed: 0,
        opponentHealed: 0,
        cursedRecoilDamage,
        cursedSummary: cursedSummary ?? 'Escaped safely from combat!',
        reflectedDamage: 0,
        drawCardsCount: 0,
        opponentDiscardCount: 0,
        burnAppliedToOpponent: 0,
        stunAppliedToOpponent: false,
        summonSpawned: null,
        playerStatBuffs: {},
        scriptNotes: [],
        nextPlayerHp: hpAfterRecoil,
        nextOpponentHp: input.opponentCurrentHp,
        playerPopText: 'ESCAPED!',
        playerPopTone: 'block',
        opponentPopText: 'DISENGAGED',
        opponentPopTone: 'block',
      };
    }

    let caughtDmg = 0;
    let oppCrit = false;
    if (!input.opponentStunned && input.opponentAction === 'ATTACK') {
      oppCrit = rng() < oPreview.critChance;
      caughtDmg = Math.max(
        1,
        Math.round(
          oppRawAttack *
            (oppCrit ? effectiveCritMult : 1) *
            cursedVulnerabilityMult
        )
      );
    }
    const totalPlayerLoss = caughtDmg + cursedRecoilDamage;
    return {
      fled: false,
      fleeChance,
      dmgToOpponent: 0,
      dmgToPlayer: totalPlayerLoss,
      playerCrit: false,
      opponentCrit: oppCrit,
      playerDodged: false,
      opponentDodged: false,
      playerMissed: false,
      playerHealed: 0,
      opponentHealed: 0,
      cursedRecoilDamage,
      cursedSummary: 'Flee failed!',
      reflectedDamage: 0,
      drawCardsCount: 0,
      opponentDiscardCount: 0,
      burnAppliedToOpponent: 0,
      stunAppliedToOpponent: false,
      summonSpawned: null,
      playerStatBuffs: {},
      scriptNotes: [],
      nextPlayerHp: Math.max(0, input.playerCurrentHp - totalPlayerLoss),
      nextOpponentHp: input.opponentCurrentHp,
      playerPopText:
        totalPlayerLoss > 0 ? `FLEE FAIL -${totalPlayerLoss}` : 'FLEE FAILED',
      playerPopTone: totalPlayerLoss > 0 ? 'damage' : 'block',
      opponentPopText: input.opponentStunned
        ? 'STUNNED'
        : input.opponentAction === 'GUARD'
          ? 'BRACED'
          : 'CAUGHT!',
      opponentPopTone: 'block',
    };
  }

  let dmgToOpponent = 0;
  let dmgToPlayer = 0;
  let playerCrit = false;
  let opponentCrit = false;
  let playerDodged = false;
  let opponentDodged = false;
  let playerMissed = false;
  let reflectedDamage = 0;

  const effectiveOppAction: 'ATTACK' | 'GUARD' = input.opponentStunned
    ? 'GUARD'
    : input.opponentAction;

  const checkPlayerHits = (): boolean => {
    if (override.playerHitRate <= 0) {
      playerMissed = true;
      return false;
    }
    if (override.playerHitRate < 100 && rng() * 100 > override.playerHitRate) {
      playerMissed = true;
      return false;
    }
    return true;
  };

  if (input.playerAction === 'ATTACK' && effectiveOppAction === 'ATTACK') {
    if (checkPlayerHits()) {
      opponentDodged = rng() < oPreview.dodgeChance;
      if (!opponentDodged) {
        playerCrit =
          Boolean(override.forcedNextCrit) ||
          cursedForcedCritMult !== null ||
          rng() < effectivePlayerCritChance;
        const mult = playerCrit
          ? cursedForcedCritMult ?? effectiveCritMult
          : 1;
        dmgToOpponent = Math.max(1, Math.round(playerRawAttack * mult));
      }
    }

    if (!input.opponentStunned) {
      playerDodged = rng() < effectivePlayerDodgeChance;
      if (!playerDodged) {
        opponentCrit = rng() < oPreview.critChance;
        const oppMult = opponentCrit ? effectiveCritMult : 1;
        dmgToPlayer = Math.max(
          1,
          Math.round(oppRawAttack * oppMult * cursedVulnerabilityMult)
        );
      }
    }
  } else if (
    input.playerAction === 'ATTACK' &&
    effectiveOppAction === 'GUARD'
  ) {
    if (checkPlayerHits()) {
      opponentDodged = input.opponentStunned
        ? false
        : rng() < oPreview.dodgeChance * 0.5;
      if (!opponentDodged) {
        playerCrit =
          Boolean(override.forcedNextCrit) ||
          cursedForcedCritMult !== null ||
          rng() < effectivePlayerCritChance;
        const mult = playerCrit
          ? cursedForcedCritMult ?? effectiveCritMult
          : 1;
        const strikePower = Math.round(playerRawAttack * mult);
        if (input.opponentStunned || cursedPierceAllGuard) {
          dmgToOpponent = strikePower;
        } else {
          const strPierce = Math.floor(effectivePlayerStats.str * 0.08);
          const totalOppGuard = oPreview.guardArmor + oGuardSkillBonus;
          dmgToOpponent = Math.max(
            0,
            Math.floor(strikePower * 0.55) + strPierce - totalOppGuard
          );
        }
      }
    }
    if (
      !input.opponentStunned &&
      dmgToOpponent + (playerScript?.bonusDamage ?? 0) <= 1 &&
      oPreview.guardCounter > 0
    ) {
      dmgToPlayer = Math.max(1, Math.round(oPreview.guardCounter * 0.6));
    }
  } else if (
    input.playerAction === 'GUARD' &&
    effectiveOppAction === 'ATTACK'
  ) {
    playerDodged = rng() < effectivePlayerDodgeChance * 0.5;
    if (!playerDodged) {
      opponentCrit = rng() < oPreview.critChance;
      const oppMult = opponentCrit ? effectiveCritMult : 1;
      const oppStrike = Math.round(oppRawAttack * oppMult);
      const totalPlayerGuard = pPreview.guardArmor + pGuardSkillBonus;
      const oppPierce = Math.floor(input.opponentStats.str * 0.07);
      const mitigated = Math.max(
        0,
        Math.floor(oppStrike * 0.52) + oppPierce - totalPlayerGuard
      );
      dmgToPlayer = Math.round(mitigated * cursedVulnerabilityMult);

      const blockedAmount = Math.max(0, oppStrike - dmgToPlayer);
      if (cursedReflectRatio > 0 && blockedAmount > 0) {
        reflectedDamage = Math.max(
          1,
          Math.round(blockedAmount * cursedReflectRatio)
        );
      } else if (dmgToPlayer === 0 && pPreview.guardCounter > 0) {
        reflectedDamage = pPreview.guardCounter;
      }
      dmgToOpponent += reflectedDamage;
    }
  } else {
    dmgToOpponent = 0;
    dmgToPlayer = 0;
  }

  // Apply Safe Script Engine outputs (Player Skill)
  const scriptNotes: string[] = [];
  let scriptPlayerHeal = 0;
  let scriptOppHeal = 0;
  let scriptSelfRecoil = 0;
  if (playerScript) {
    if (playerScript.bonusDamage > 0 && !playerMissed) {
      const bonus = playerCrit
        ? Math.round(playerScript.bonusDamage * effectiveCritMult)
        : playerScript.bonusDamage;
      dmgToOpponent += bonus;
    }
    if (playerScript.healSelf > 0) {
      scriptPlayerHeal += playerScript.healSelf;
    }
    if (playerScript.healEnemy > 0) {
      scriptOppHeal += playerScript.healEnemy;
    }
    if (playerScript.selfRecoilDamage > 0) {
      scriptSelfRecoil += playerScript.selfRecoilDamage;
    }
    if (playerScript.reflectPercent > 0 && dmgToPlayer > 0) {
      const extraReflect = Math.max(
        1,
        Math.round(dmgToPlayer * (playerScript.reflectPercent / 100))
      );
      reflectedDamage += extraReflect;
      dmgToOpponent += extraReflect;
    }
    scriptNotes.push(...playerScript.appliedDescriptions);
  }

  // Apply Safe Script Engine outputs (Opponent Skill, e.g. Admin Monster skills)
  if (opponentScript) {
    if (opponentScript.bonusDamage > 0 && !playerDodged) {
      dmgToPlayer += opponentScript.bonusDamage;
    }
    if (opponentScript.healSelf > 0) {
      scriptOppHeal += opponentScript.healSelf;
    }
    if (opponentScript.healEnemy > 0) {
      scriptPlayerHeal += opponentScript.healEnemy;
    }
    scriptNotes.push(...opponentScript.appliedDescriptions.map((n) => `Enemy ${n}`));
  }

  cursedRecoilDamage += scriptSelfRecoil;

  const directHeal = Math.max(
    0,
    Math.round((input.playerSkill?.healAmount ?? 0) + scriptPlayerHeal)
  );
  const siphonHeal =
    cursedLifestealRatio > 0 && dmgToOpponent > 0
      ? Math.max(1, Math.round(dmgToOpponent * cursedLifestealRatio))
      : 0;
  const playerHealed = siphonHeal + directHeal;

  const scriptSummonHp = playerScript?.summonHp ?? 0;
  const scriptSummonDmg = playerScript?.summonDamage ?? 0;
  const summonWardMitigation =
    input.playerAction !== 'GUARD' &&
    ((input.playerSkill?.summonHp ?? 0) > 0 || scriptSummonHp > 0) &&
    dmgToPlayer > 0
      ? Math.min(
          dmgToPlayer,
          Math.max(
            1,
            Math.floor(((input.playerSkill?.summonHp ?? 0) + scriptSummonHp) * 0.25)
          )
        )
      : 0;
  dmgToPlayer = Math.max(0, dmgToPlayer - summonWardMitigation);

  const totalHpDeltaToPlayer = dmgToPlayer + cursedRecoilDamage - playerHealed;
  const nextPlayerHp = Math.max(
    0,
    Math.min(input.playerMaxHp, input.playerCurrentHp - totalHpDeltaToPlayer)
  );
  const nextOpponentHp = Math.max(
    0,
    Math.min(
      input.opponentMaxHp,
      input.opponentCurrentHp - dmgToOpponent + scriptOppHeal
    )
  );

  const oppPopText = playerMissed
    ? 'MISSED!'
    : opponentDodged
      ? 'DODGED!'
      : dmgToOpponent > 0
        ? reflectedDamage > 0 && input.playerAction === 'GUARD'
          ? `REFLECT -${dmgToOpponent}`
          : playerCrit
            ? `CRIT -${dmgToOpponent}`
            : `-${dmgToOpponent}`
        : input.opponentStunned
          ? 'STUNNED'
          : 'FULL BLOCK';

  const netSelfDamageShown = dmgToPlayer + cursedRecoilDamage;
  const plyPopText = playerDodged
    ? 'DODGED!'
    : playerHealed > 0 && netSelfDamageShown === 0
      ? `+${playerHealed} HP`
      : netSelfDamageShown > 0
        ? opponentCrit
          ? `CRIT -${netSelfDamageShown}`
          : `-${netSelfDamageShown}`
        : 'FULL BLOCK';

  return {
    fled: false,
    fleeChance,
    dmgToOpponent,
    dmgToPlayer: netSelfDamageShown,
    playerCrit,
    opponentCrit,
    playerDodged,
    opponentDodged,
    playerMissed,
    playerHealed,
    opponentHealed: scriptOppHeal,
    cursedRecoilDamage,
    cursedSummary,
    reflectedDamage,
    drawCardsCount:
      (input.playerSkill?.drawCardsCount ?? 0) + (playerScript?.drawCards ?? 0),
    opponentDiscardCount: playerScript?.discardEnemyCards ?? 0,
    burnAppliedToOpponent: playerScript?.burnEnemyDamage ?? 0,
    stunAppliedToOpponent: Boolean(playerScript?.stunEnemy),
    summonSpawned:
      scriptSummonHp > 0 || scriptSummonDmg > 0
        ? { hp: scriptSummonHp, dmg: scriptSummonDmg }
        : null,
    playerStatBuffs: playerScript?.statBuffs ?? {},
    scriptNotes,
    nextPlayerHp,
    nextOpponentHp,
    playerPopText: plyPopText,
    playerPopTone: netSelfDamageShown > 0 ? 'damage' : 'block',
    opponentPopText: oppPopText,
    opponentPopTone: dmgToOpponent > 0 ? 'damage' : 'block',
  };
}
