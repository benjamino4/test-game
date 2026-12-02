import {
  CombatAction,
  GameEngineConfig,
  GameUiConfig,
  PlayerStats,
  SkillCardData,
} from '../types';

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
    monsterTier === 'Mythic'
      ? 1.8
      : monsterTier === 'Legendary'
        ? 1.5
        : monsterTier === 'Epic'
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
  const wisMult = 1 + stats.wis * engine.wisSkillPotencyPerPoint;
  const scale = getCombatScaleRatio(engine);
  if (skill.isCursed) {
    return Math.max(1, Math.round((skill.bonusDamage ?? 0) * scale * wisMult));
  }
  if (skill.type === 'attack') {
    return Math.max(1, Math.round((skill.bonusDamage ?? 5) * scale * wisMult));
  }
  if (skill.type === 'utility') {
    return Math.max(1, Math.round((skill.bonusDamage ?? 4) * scale * wisMult));
  }
  return 0;
}

function getAmplifiedSkillGuardBonus(
  skill: SkillCardData | null,
  stats: PlayerStats,
  engine: GameEngineConfig
): number {
  if (!skill) return 0;
  const wisMult = 1 + stats.wis * engine.wisSkillPotencyPerPoint;
  const scale = getCombatScaleRatio(engine);
  if (skill.isCursed && (skill.bonusBlock ?? 0) > 0) {
    return Math.max(1, Math.round((skill.bonusBlock ?? 0) * scale * wisMult));
  }
  if (skill.type === 'guard') {
    return Math.max(1, Math.round((skill.bonusBlock ?? 6) * scale * wisMult));
  }
  return 0;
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
  playerHealed: number;
  cursedRecoilDamage: number;
  cursedSummary: string | null;
  reflectedDamage: number;
  nextPlayerHp: number;
  nextOpponentHp: number;
  playerPopText: string;
  playerPopTone: 'damage' | 'block';
  opponentPopText: string;
  opponentPopTone: 'damage' | 'block';
}

export function resolveCombatTurn(input: CombatTurnInput): CombatTurnResult {
  const engine = input.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const rng = input.rng ?? Math.random;
  const scenarioMult =
    typeof input.scenarioDamageMultiplier === 'number' &&
    Number.isFinite(input.scenarioDamageMultiplier)
      ? Math.max(0.5, Math.min(2.5, input.scenarioDamageMultiplier))
      : 1;

  const pPreview = computeCombatStatsPreview(input.playerStats, engine);
  const oPreview = computeCombatStatsPreview(input.opponentStats, engine);

  const pAtkSkillBonus = getAmplifiedSkillAttackBonus(
    input.playerSkill,
    input.playerStats,
    engine
  );
  const pGuardSkillBonus = getAmplifiedSkillGuardBonus(
    input.playerSkill,
    input.playerStats,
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
      (pPreview.baseAttack + pAtkSkillBonus - input.opponentStats.vit * vitDefRatio) *
        scenarioMult
    )
  );
  const oppRawAttack = Math.max(
    1,
    Math.round(
      (oPreview.baseAttack + oAtkSkillBonus - input.playerStats.vit * vitDefRatio) *
        scenarioMult
    )
  );

  // Cursed Card Unique Effects + Recoil Penalties (WIS cushions self-recoil)
  let cursedRecoilDamage = 0;
  let cursedSummary: string | null = null;
  let cursedPierceAllGuard = false;
  let cursedLifestealRatio = 0;
  let cursedReflectRatio = 0;
  let cursedForcedCritMult: number | null = null;
  let cursedVulnerabilityMult = 1;

  if (input.playerSkill?.isCursed) {
    const wisCushion = input.playerStats.wis * 0.04;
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
        cursedForcedCritMult = Math.max(engine.lukCritMultiplier, 2.15);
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
    input.playerStats,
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
        playerHealed: 0,
        cursedRecoilDamage,
        cursedSummary: cursedSummary ?? 'Escaped safely from combat!',
        reflectedDamage: 0,
        nextPlayerHp: hpAfterRecoil,
        nextOpponentHp: input.opponentCurrentHp,
        playerPopText: 'ESCAPED!',
        playerPopTone: 'block',
        opponentPopText: 'DISENGAGED',
        opponentPopTone: 'block',
      };
    }

    // Failed Flee: player is caught off-guard if enemy attacks!
    let caughtDmg = 0;
    let oppCrit = false;
    if (input.opponentAction === 'ATTACK') {
      oppCrit = rng() < oPreview.critChance;
      caughtDmg = Math.max(
        1,
        Math.round(
          oppRawAttack *
            (oppCrit ? engine.lukCritMultiplier : 1) *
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
      playerHealed: 0,
      cursedRecoilDamage,
      cursedSummary: 'Flee failed!',
      reflectedDamage: 0,
      nextPlayerHp: Math.max(0, input.playerCurrentHp - totalPlayerLoss),
      nextOpponentHp: input.opponentCurrentHp,
      playerPopText:
        totalPlayerLoss > 0 ? `FLEE FAIL -${totalPlayerLoss}` : 'FLEE FAILED',
      playerPopTone: totalPlayerLoss > 0 ? 'damage' : 'block',
      opponentPopText:
        input.opponentAction === 'GUARD' ? 'BRACED' : 'CAUGHT!',
      opponentPopTone: 'block',
    };
  }

  let dmgToOpponent = 0;
  let dmgToPlayer = 0;
  let playerCrit = false;
  let opponentCrit = false;
  let playerDodged = false;
  let opponentDodged = false;
  let reflectedDamage = 0;

  if (input.playerAction === 'ATTACK' && input.opponentAction === 'ATTACK') {
    // Player Strikes Opponent
    opponentDodged = rng() < oPreview.dodgeChance;
    if (!opponentDodged) {
      playerCrit =
        cursedForcedCritMult !== null || rng() < pPreview.critChance;
      const mult = playerCrit
        ? cursedForcedCritMult ?? engine.lukCritMultiplier
        : 1;
      dmgToOpponent = Math.max(1, Math.round(playerRawAttack * mult));
    }

    // Opponent Strikes Player
    playerDodged = rng() < pPreview.dodgeChance;
    if (!playerDodged) {
      opponentCrit = rng() < oPreview.critChance;
      const oppMult = opponentCrit ? engine.lukCritMultiplier : 1;
      dmgToPlayer = Math.max(
        1,
        Math.round(oppRawAttack * oppMult * cursedVulnerabilityMult)
      );
    }
  } else if (
    input.playerAction === 'ATTACK' &&
    input.opponentAction === 'GUARD'
  ) {
    opponentDodged = rng() < oPreview.dodgeChance * 0.5;
    if (!opponentDodged) {
      playerCrit =
        cursedForcedCritMult !== null || rng() < pPreview.critChance;
      const mult = playerCrit
        ? cursedForcedCritMult ?? engine.lukCritMultiplier
        : 1;
      const strikePower = Math.round(playerRawAttack * mult);
      if (cursedPierceAllGuard) {
        dmgToOpponent = strikePower;
      } else {
        const strPierce = Math.floor(input.playerStats.str * 0.08);
        const totalOppGuard = oPreview.guardArmor + oGuardSkillBonus;
        dmgToOpponent = Math.max(
          0,
          Math.floor(strikePower * 0.55) + strPierce - totalOppGuard
        );
      }
    }
    // Opponent's CHA counter-pressure chips reckless attacker when guard holds
    if (dmgToOpponent <= 1 && oPreview.guardCounter > 0) {
      dmgToPlayer = Math.max(1, Math.round(oPreview.guardCounter * 0.6));
    }
  } else if (
    input.playerAction === 'GUARD' &&
    input.opponentAction === 'ATTACK'
  ) {
    playerDodged = rng() < pPreview.dodgeChance * 0.5;
    if (!playerDodged) {
      opponentCrit = rng() < oPreview.critChance;
      const oppMult = opponentCrit ? engine.lukCritMultiplier : 1;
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
    // GUARD vs GUARD
    dmgToOpponent = 0;
    dmgToPlayer = 0;
  }

  // Soul Siphon heal & Cursed recoil resolution
  const playerHealed =
    cursedLifestealRatio > 0 && dmgToOpponent > 0
      ? Math.max(1, Math.round(dmgToOpponent * cursedLifestealRatio))
      : 0;

  const totalHpDeltaToPlayer = dmgToPlayer + cursedRecoilDamage - playerHealed;
  const nextPlayerHp = Math.max(
    0,
    Math.min(input.playerMaxHp, input.playerCurrentHp - totalHpDeltaToPlayer)
  );
  const nextOpponentHp = Math.max(0, input.opponentCurrentHp - dmgToOpponent);

  const oppPopText = opponentDodged
    ? 'DODGED!'
    : dmgToOpponent > 0
      ? reflectedDamage > 0 && input.playerAction === 'GUARD'
        ? `REFLECT -${dmgToOpponent}`
        : playerCrit
          ? `CRIT -${dmgToOpponent}`
          : `-${dmgToOpponent}`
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
    playerHealed,
    cursedRecoilDamage,
    cursedSummary,
    reflectedDamage,
    nextPlayerHp,
    nextOpponentHp,
    playerPopText: plyPopText,
    playerPopTone: netSelfDamageShown > 0 ? 'damage' : 'block',
    opponentPopText: oppPopText,
    opponentPopTone: dmgToOpponent > 0 ? 'damage' : 'block',
  };
}
