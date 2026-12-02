import { GameEngineConfig, SkillCardData, SkillCardProgress } from '../types';
import { DEFAULT_ENGINE_CONFIG } from './battleEngine';

export const MAX_CURSED_CARDS_IN_DECK = 1;
export const MIN_CARDS_IN_DECK = 3;

export const DEFAULT_SKILL_PROGRESS: SkillCardProgress = {
  level: 1,
  xp: 0,
  usageCount: 0,
};

export function getSkillProgressKey(
  card: Pick<SkillCardData, 'id' | 'baseCardId' | 'name'>
): string {
  if (card.baseCardId) return card.baseCardId;
  return card.id.replace(/-match-\d+(?:-\d+)?$/, '');
}

export function getSkillLevelBonusIncrement(
  card: Pick<SkillCardData, 'rarity' | 'isCursed'>
): number {
  if (card.isCursed || card.rarity === 'Mythic') return 3;
  return 2;
}

export function resolveSkillCardWithProgress(
  card: SkillCardData,
  progress?: SkillCardProgress | null
): SkillCardData {
  const prog = progress ?? {
    level: Math.max(1, card.level ?? 1),
    xp: Math.max(0, card.xp ?? 0),
    usageCount: Math.max(0, card.usageCount ?? 0),
  };

  const level = Math.max(1, prog.level);
  const extraLevels = level - 1;
  const stepPerLevel = getSkillLevelBonusIncrement(card);
  const extraPotency = extraLevels * stepPerLevel;

  let nextBonusDamage = card.bonusDamage;
  let nextBonusBlock = card.bonusBlock;
  let nextEffect = card.effect;
  let nextMath = card.mathBreakdown;

  if (typeof card.bonusDamage === 'number' && card.bonusDamage > 0) {
    nextBonusDamage = card.bonusDamage + extraPotency;
    if (card.isCursed) {
      nextEffect = card.effect.replace(
        /\+\d+\s*(DMG|Power boost)/i,
        `+${nextBonusDamage} $1`
      );
    } else if (card.type === 'utility') {
      nextEffect = `+${nextBonusDamage} Power boost`;
    } else {
      nextEffect = `+${nextBonusDamage} DMG next hit`;
    }
    if (extraPotency > 0) {
      nextMath = `${card.mathBreakdown ?? card.effect} (Lv.${level} Auto-Buff: +${extraPotency})`;
    }
  } else if (typeof card.bonusBlock === 'number' && card.bonusBlock > 0) {
    nextBonusBlock = card.bonusBlock + extraPotency;
    if (card.isCursed) {
      nextEffect = card.effect.replace(/Block \+\d+/i, `Block +${nextBonusBlock}`);
    } else {
      nextEffect = `Block +${nextBonusBlock} DMG`;
    }
    if (extraPotency > 0) {
      nextMath = `${card.mathBreakdown ?? card.effect} (Lv.${level} Auto-Buff: +${extraPotency})`;
    }
  }

  return {
    ...card,
    level,
    xp: prog.xp,
    usageCount: prog.usageCount,
    bonusDamage: nextBonusDamage,
    bonusBlock: nextBonusBlock,
    effect: nextEffect,
    mathBreakdown: nextMath,
  };
}

export function applySkillBattleProgress(params: {
  progressMap: Record<string, SkillCardProgress>;
  usedCards: Pick<SkillCardData, 'id' | 'baseCardId' | 'name'>[];
  deckCardIds: string[];
  didWin: boolean;
  engineConfig?: GameEngineConfig;
}): {
  nextProgressMap: Record<string, SkillCardProgress>;
  leveledUpKeys: string[];
} {
  const engine = params.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const xpPerLevel = Math.max(20, Math.round(engine.skillXpPerLevel));
  const useXp = Math.max(5, Math.round(engine.skillXpPerUse));
  const battleXp = Math.max(
    5,
    Math.round(engine.skillXpPerBattle * (params.didWin ? 1.5 : 0.8))
  );

  const usageCountsThisMatch = new Map<string, number>();
  for (const card of params.usedCards) {
    const key = getSkillProgressKey(card);
    usageCountsThisMatch.set(key, (usageCountsThisMatch.get(key) ?? 0) + 1);
  }

  const nextMap: Record<string, SkillCardProgress> = { ...params.progressMap };
  const leveledUpKeys: string[] = [];

  const targetKeys = new Set<string>([
    ...params.deckCardIds,
    ...Array.from(usageCountsThisMatch.keys()),
  ]);

  for (const key of targetKeys) {
    const uses = usageCountsThisMatch.get(key) ?? 0;
    const isInDeck = params.deckCardIds.includes(key);
    if (uses === 0 && !isInDeck) continue;

    const current = nextMap[key] ?? { ...DEFAULT_SKILL_PROGRESS };
    const gainedXp = uses * useXp + (isInDeck ? battleXp : 0);
    const totalXp = current.xp + gainedXp;
    const levelsGained = Math.floor(totalXp / xpPerLevel);
    const nextXp = totalXp % xpPerLevel;
    const nextLevel = current.level + levelsGained;

    if (levelsGained > 0) {
      leveledUpKeys.push(key);
    }

    nextMap[key] = {
      level: nextLevel,
      xp: nextXp,
      usageCount: current.usageCount + uses,
    };
  }

  return {
    nextProgressMap: nextMap,
    leveledUpKeys,
  };
}

export function canToggleDeckCard(params: {
  card: SkillCardData;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
}): { ok: true; nextAction: 'add' | 'remove' } | { ok: false; error: string } {
  const isCurrentlyInDeck = params.activeDeckIds.includes(params.card.id);

  if (isCurrentlyInDeck) {
    if (params.activeDeckIds.length <= MIN_CARDS_IN_DECK) {
      return {
        ok: false,
        error: `Minimum ${MIN_CARDS_IN_DECK} Skill Cards must stay in your Deck.`,
      };
    }
    return { ok: true, nextAction: 'remove' };
  }

  if (params.card.isCursed) {
    const existingCursed = params.inventoryCards.find(
      (c) => c.id !== params.card.id && c.isCursed && params.activeDeckIds.includes(c.id)
    );
    if (existingCursed) {
      return {
        ok: false,
        error: `Only ${MAX_CURSED_CARDS_IN_DECK} Cursed Card allowed in Deck at a time (${existingCursed.name} is equipped).`,
      };
    }
  }

  return { ok: true, nextAction: 'add' };
}
