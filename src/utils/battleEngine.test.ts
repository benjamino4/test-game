import test from 'node:test';
import assert from 'node:assert/strict';
import { CURSED_SKILL_CARDS } from '../data/skills';
import { MONSTER_ROSTER } from '../data/monsters';
import { PlayerStats, SkillCardData } from '../types';
import {
  computeCombatStatsPreview,
  computeFleeSuccessChance,
  computeMaxHp,
  computePvmRetreatPenalty,
  DEFAULT_ENGINE_CONFIG,
  resolveCombatTurn,
} from './battleEngine';

const BALANCED_STATS: PlayerStats = {
  str: 10,
  agi: 10,
  wis: 10,
  vit: 10,
  cha: 10,
  luk: 10,
};

test('HP strictly follows VIT 1:1 via computeMaxHp for players and all monsters', () => {
  assert.equal(computeMaxHp(10), 10);
  assert.equal(computeMaxHp(20), 20);

  for (const monster of MONSTER_ROSTER) {
    assert.equal(
      monster.character.maxVit,
      computeMaxHp(monster.character.stats.vit),
      `${monster.character.name} HP should match its VIT 1:1`
    );
  }
});

test('every one of the 6 stats affects battle preview and turn resolution fairly', () => {
  const basePreview = computeCombatStatsPreview(BALANCED_STATS);

  const highStr = computeCombatStatsPreview({ ...BALANCED_STATS, str: 25 });
  const highAgi = computeCombatStatsPreview({ ...BALANCED_STATS, agi: 25 });
  const highWis = computeCombatStatsPreview({ ...BALANCED_STATS, wis: 25 });
  const highVit = computeCombatStatsPreview({ ...BALANCED_STATS, vit: 25 });
  const highCha = computeCombatStatsPreview({ ...BALANCED_STATS, cha: 25 });
  const highLuk = computeCombatStatsPreview({ ...BALANCED_STATS, luk: 25 });

  assert.ok(highStr.baseAttack > basePreview.baseAttack, 'STR increases baseAttack');
  assert.ok(highAgi.baseAttack > basePreview.baseAttack, 'AGI increases swift attack');
  assert.ok(highAgi.dodgeChance > basePreview.dodgeChance, 'AGI increases dodge');
  assert.ok(highAgi.fleeChance > basePreview.fleeChance, 'AGI increases flee');
  assert.ok(highWis.skillPotencyPct > basePreview.skillPotencyPct, 'WIS increases skill potency');
  assert.ok(highVit.maxHp > basePreview.maxHp && highVit.guardArmor > basePreview.guardArmor, 'VIT increases Max HP and guard armor');
  assert.ok(highCha.guardArmor > basePreview.guardArmor && highCha.guardCounter > basePreview.guardCounter, 'CHA increases guard mitigation & counter');
  assert.ok(highLuk.critChance > basePreview.critChance && highLuk.fleeChance > basePreview.fleeChance, 'LUK increases crit & flee');
});

test('FLEE action escapes cleanly on good roll and takes counter-hit if failed against ATTACK', () => {
  const highAgiChance = computeFleeSuccessChance(
    { ...BALANCED_STATS, agi: 28, luk: 18 },
    BALANCED_STATS
  );
  assert.ok(highAgiChance > 0.65);

  const escaped = resolveCombatTurn({
    playerAction: 'FLEE',
    opponentAction: 'ATTACK',
    playerStats: { ...BALANCED_STATS, agi: 28, luk: 18 },
    opponentStats: BALANCED_STATS,
    playerSkill: null,
    opponentSkill: null,
    playerCurrentHp: 9,
    playerMaxHp: 10,
    opponentCurrentHp: 10,
    opponentMaxHp: 10,
    rng: () => 0.1,
  });
  assert.equal(escaped.fled, true);
  assert.equal(escaped.dmgToPlayer, 0);
  assert.equal(escaped.nextPlayerHp, 9);

  const failedFlee = resolveCombatTurn({
    playerAction: 'FLEE',
    opponentAction: 'ATTACK',
    playerStats: BALANCED_STATS,
    opponentStats: { ...BALANCED_STATS, str: 18 },
    playerSkill: null,
    opponentSkill: null,
    playerCurrentHp: 10,
    playerMaxHp: 10,
    opponentCurrentHp: 10,
    opponentMaxHp: 10,
    rng: () => 0.99,
  });
  assert.equal(failedFlee.fled, false);
  assert.ok(failedFlee.dmgToPlayer > 0);
  assert.ok(failedFlee.nextPlayerHp < 10);
});

test('Cursed cards deliver massive buffs / unique effects while inflicting explicit self-penalties', () => {
  const bloodPact: SkillCardData = {
    ...CURSED_SKILL_CARDS[0],
    id: 'cursed-test-1',
  };
  const mirrorCurse: SkillCardData = {
    ...CURSED_SKILL_CARDS[1],
    id: 'cursed-test-2',
  };

  // Crimson Blood Pact pierces GUARD armor cleanly and applies HP recoil
  const pactTurn = resolveCombatTurn({
    playerAction: 'ATTACK',
    opponentAction: 'GUARD',
    playerStats: { ...BALANCED_STATS, str: 16, wis: 12 },
    opponentStats: { ...BALANCED_STATS, vit: 20, cha: 18 },
    playerSkill: bloodPact,
    opponentSkill: {
      id: 'opp-grd',
      name: 'Wall',
      effect: 'Block +8 DMG',
      type: 'guard',
      bonusBlock: 8,
    },
    playerCurrentHp: 10,
    playerMaxHp: 10,
    opponentCurrentHp: 20,
    opponentMaxHp: 20,
    engineConfig: DEFAULT_ENGINE_CONFIG,
    rng: () => 0.5,
  });
  assert.ok(pactTurn.dmgToOpponent >= 5, 'Blood Pact ignores enemy Guard');
  assert.ok(pactTurn.cursedRecoilDamage >= 1, 'Blood Pact inflicts recoil');
  assert.ok(pactTurn.nextPlayerHp < 10);

  // Abyssal Mirror Curse reflects incoming attack while inflicting bleed cost
  const mirrorTurn = resolveCombatTurn({
    playerAction: 'GUARD',
    opponentAction: 'ATTACK',
    playerStats: { ...BALANCED_STATS, vit: 16, cha: 14 },
    opponentStats: { ...BALANCED_STATS, str: 20 },
    playerSkill: mirrorCurse,
    opponentSkill: null,
    playerCurrentHp: 16,
    playerMaxHp: 16,
    opponentCurrentHp: 10,
    opponentMaxHp: 10,
    rng: () => 0.5,
  });
  assert.ok(mirrorTurn.reflectedDamage > 0, 'Abyssal Mirror reflects incoming damage');
  assert.ok(mirrorTurn.cursedRecoilDamage >= 1, 'Abyssal Mirror costs bleed HP');
});

test('PVM retreat penalty scales by monster tier and never drops coins below zero', () => {
  const commonAbandon = computePvmRetreatPenalty(1200, 'Common', 'abandon');
  const mythicAbandon = computePvmRetreatPenalty(1200, 'Mythic', 'abandon');
  const mythicFlee = computePvmRetreatPenalty(1200, 'Mythic', 'flee');
  const brokeAbandon = computePvmRetreatPenalty(40, 'Mythic', 'abandon');

  assert.equal(commonAbandon.coinPenalty, 120);
  assert.ok(mythicAbandon.coinPenalty > commonAbandon.coinPenalty);
  assert.ok(mythicAbandon.coinPenalty > mythicFlee.coinPenalty);
  assert.equal(brokeAbandon.coinPenalty, 40);
});

