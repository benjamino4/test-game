import { HIDDEN_SCENARIO_ARENAS, getArenaBackdropById } from '../data/arenas';
import { MONSTER_ROSTER } from '../data/monsters';
import { DOKKAEBI_PACK_POOL } from '../data/skills';
import {
  ArenaBackdropConfig,
  Character,
  MonsterDefinition,
  SkillCardData,
} from '../types';

export function shouldHideMonsterInfo(
  character: Pick<Character, 'hideStats' | 'monsterTier'> | null | undefined
): boolean {
  if (!character) return false;
  if (character.hideStats) return true;
  return (
    character.monsterTier === 'Legendary' || character.monsterTier === 'Mythic'
  );
}

export function formatCharacterStatReadout(
  value: number | string,
  character: Pick<Character, 'hideStats' | 'monsterTier'>
): string {
  return shouldHideMonsterInfo(character) ? '??' : String(value);
}

export function rollMonsterEncounter(
  rng: () => number = Math.random,
  roster: MonsterDefinition[] = MONSTER_ROSTER
): MonsterDefinition {
  if (roster.length === 0) {
    throw new Error('Monster roster cannot be empty.');
  }

  const totalWeight = roster.reduce(
    (sum, item) => sum + Math.max(0, item.encounterWeight),
    0
  );
  if (totalWeight <= 0) {
    return roster[0];
  }

  const roll = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  let cumulative = 0;
  for (const monster of roster) {
    cumulative += Math.max(0, monster.encounterWeight);
    if (roll < cumulative) {
      return monster;
    }
  }
  return roster[roster.length - 1];
}

export function createMonsterFighterCharacter(
  monster: MonsterDefinition
): Character {
  return {
    ...monster.character,
    stats: { ...monster.character.stats },
    currentVit: monster.character.maxVit,
  };
}

export function getMonsterBadOmenArena(
  monster: MonsterDefinition
): ArenaBackdropConfig {
  return getArenaBackdropById(monster.badOmenArenaId);
}

export interface HiddenScenarioEvalInput {
  turnNumber: number;
  playerHpPct: number;
  opponentHpPct: number;
  triggeredScenarioIds: string[];
  isMonsterBattle: boolean;
  rng?: () => number;
  scenarios?: ArenaBackdropConfig[];
}

/**
 * Evaluates mid-battle whether a Hidden Scenario triggers automatically.
 * Fires during active combat (Turn 2+ or when either combatant drops below 70% HP),
 * dynamically changing the battle arena backdrop even mid-fight.
 */
export function evaluateHiddenScenarioTrigger(
  input: HiddenScenarioEvalInput
): ArenaBackdropConfig | null {
  const scenarios = input.scenarios ?? HIDDEN_SCENARIO_ARENAS;
  if (scenarios.length === 0) return null;

  const available = scenarios.filter(
    (scene) => !input.triggeredScenarioIds.includes(scene.id)
  );
  if (available.length === 0) return null;

  const rng = input.rng ?? Math.random;

  // Never trigger before Turn 2 unless someone is already heavily wounded (< 70% HP)
  const lowHp = input.playerHpPct <= 70 || input.opponentHpPct <= 70;
  if (input.turnNumber < 2 && !lowHp) {
    return null;
  }

  let triggerChance = 0.42;
  if (input.turnNumber >= 3) triggerChance += 0.25;
  if (lowHp) triggerChance += 0.22;
  if (input.isMonsterBattle) triggerChance += 0.1;

  // Guarantee at least one Hidden Scenario shift by Turn 3 if none has triggered yet
  if (input.triggeredScenarioIds.length === 0 && input.turnNumber >= 2 && lowHp) {
    triggerChance = 1;
  }
  if (input.triggeredScenarioIds.length === 0 && input.turnNumber >= 3) {
    triggerChance = 1;
  }

  if (rng() > Math.min(1, triggerChance)) {
    return null;
  }

  const pickIndex = Math.floor(
    Math.max(0, Math.min(0.999999, rng())) * available.length
  );
  return available[pickIndex];
}

export function pickMonsterExclusiveSkill(
  monster: MonsterDefinition,
  rng: () => number = Math.random,
  counter = 1
): SkillCardData {
  const pool = monster.exclusiveSkills;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  const template = pool[idx];
  return {
    ...template,
    id: `monster-skill-${monster.id}-${Date.now()}-${counter}`,
  };
}

export function rollMonsterSkillDrop(params: {
  monster: MonsterDefinition;
  ownedCardNames: string[];
  scenarioTriggered: boolean;
  rng?: () => number;
  idSeed?: number;
}): SkillCardData | null {
  const rng = params.rng ?? Math.random;
  const effectiveDropRate = Math.min(
    0.85,
    params.monster.dropRate + (params.scenarioTriggered ? 0.12 : 0)
  );

  if (rng() > effectiveDropRate) {
    return null;
  }

  const unowned = params.monster.exclusiveSkills.filter(
    (skill) => !params.ownedCardNames.includes(skill.name)
  );
  const pool =
    unowned.length > 0 ? unowned : params.monster.exclusiveSkills;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  const chosen = pool[idx];

  return {
    ...chosen,
    id: `monster-drop-${params.monster.id}-${params.idSeed ?? Date.now()}`,
  };
}

export function getMonsterVictoryRewards(
  monster: MonsterDefinition,
  didWin: boolean,
  scenarioTriggered: boolean
): {
  grossCoins: number;
  taxDeducted: number;
  netCoins: number;
  xpAwarded: number;
} {
  if (!didWin) {
    const grossCoins = 60;
    const taxDeducted = Math.floor(grossCoins * 0.05);
    return {
      grossCoins,
      taxDeducted,
      netCoins: grossCoins - taxDeducted,
      xpAwarded: 45,
    };
  }

  const scenarioCoinBonus = scenarioTriggered
    ? Math.round(monster.rewardCoins * 0.2)
    : 0;
  const scenarioXpBonus = scenarioTriggered
    ? Math.round(monster.rewardXp * 0.2)
    : 0;

  const grossCoins = monster.rewardCoins + scenarioCoinBonus;
  const taxDeducted = Math.floor(grossCoins * 0.05);

  return {
    grossCoins,
    taxDeducted,
    netCoins: grossCoins - taxDeducted,
    xpAwarded: monster.rewardXp + scenarioXpBonus,
  };
}

export function verifyMonsterSkillsNotInPackPool(): boolean {
  const packNames = new Set(DOKKAEBI_PACK_POOL.map((card) => card.name));
  return MONSTER_ROSTER.every((monster) =>
    monster.exclusiveSkills.every((skill) => !packNames.has(skill.name))
  );
}
