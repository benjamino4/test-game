import test from 'node:test';
import assert from 'node:assert/strict';
import { CURSED_SKILL_CARDS, STARTER_INVENTORY } from '../data/skills';
import { SkillCardData, SkillCardProgress } from '../types';
import {
  applySkillBattleProgress,
  canToggleDeckCard,
  resolveSkillCardWithProgress,
} from './skillProgression';

test('skill cards gain XP from battle usage and auto-level buffs without manual stat points', () => {
  const baseCard = STARTER_INVENTORY[0]; // Breaker Cleave, +5 DMG
  let progressMap: Record<string, SkillCardProgress> = {};

  // Use Breaker Cleave twice across 2 battles
  for (let i = 0; i < 2; i += 1) {
    const res = applySkillBattleProgress({
      progressMap,
      usedCards: [
        { ...baseCard, id: `${baseCard.id}-match-${i}`, baseCardId: baseCard.id },
        { ...baseCard, id: `${baseCard.id}-match-${i}-b`, baseCardId: baseCard.id },
      ],
      deckCardIds: [baseCard.id],
      didWin: true,
    });
    progressMap = res.nextProgressMap;
  }

  const prog = progressMap[baseCard.id];
  assert.ok(prog, 'Progress should be recorded');
  assert.equal(prog.usageCount, 4);
  assert.ok(prog.level >= 2, `Expected Lv.2+, got Lv.${prog.level}`);

  const upgraded = resolveSkillCardWithProgress(baseCard, prog);
  assert.ok(
    (upgraded.bonusDamage ?? 0) > (baseCard.bonusDamage ?? 0),
    'Auto-leveled skill card must have higher bonusDamage'
  );
  assert.match(upgraded.effect, /\+\d+ DMG next hit/);
  assert.equal(upgraded.level, prog.level);
});

test('cursed cards enforce 1-card-at-a-time limit inside active deck', () => {
  const cursed1: SkillCardData = { ...CURSED_SKILL_CARDS[0], id: 'cursed-1' };
  const cursed2: SkillCardData = { ...CURSED_SKILL_CARDS[1], id: 'cursed-2' };
  const regular = STARTER_INVENTORY.slice(0, 3);
  const inventory = [...regular, cursed1, cursed2];

  // Equipping first cursed card succeeds
  const firstCheck = canToggleDeckCard({
    card: cursed1,
    inventoryCards: inventory,
    activeDeckIds: regular.map((c) => c.id),
  });
  assert.equal(firstCheck.ok, true);

  // Equipping a second cursed card while cursed1 is active is blocked
  const secondCheck = canToggleDeckCard({
    card: cursed2,
    inventoryCards: inventory,
    activeDeckIds: [...regular.map((c) => c.id), cursed1.id],
  });
  assert.equal(secondCheck.ok, false);

  // Unequipping cursed1 when deck has >3 cards succeeds
  const unequipCheck = canToggleDeckCard({
    card: cursed1,
    inventoryCards: inventory,
    activeDeckIds: [...regular.map((c) => c.id), cursed1.id],
  });
  assert.equal(unequipCheck.ok, true);
});
