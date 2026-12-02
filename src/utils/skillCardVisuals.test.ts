import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTcgSkillMetadata,
  resolveSkillArtwork,
  TCG_ARTWORK_BY_KEY,
} from './skillCardVisuals';
import { STARTER_INVENTORY, DOKKAEBI_PACK_POOL } from '../data/skills';

test('resolveSkillArtwork assigns a valid generated TCG asset to every starter and pack card', () => {
  const allCards = [...STARTER_INVENTORY, ...DOKKAEBI_PACK_POOL];
  for (const card of allCards) {
    const url = resolveSkillArtwork(card);
    assert.ok(url.startsWith('/src/assets/images/tcg_art_'), `Expected generated art for ${card.name}, got ${url}`);
    assert.ok(url.endsWith('.jpg'));
  }
});

test('resolveSkillArtwork falls back cleanly by skill type for unknown card names', () => {
  assert.equal(
    resolveSkillArtwork({ name: 'Unknown Slash', type: 'attack' }),
    TCG_ARTWORK_BY_KEY.crimsonCleave
  );
  assert.equal(
    resolveSkillArtwork({ name: 'Unknown Shield', type: 'guard' }),
    TCG_ARTWORK_BY_KEY.aegisWard
  );
  assert.equal(
    resolveSkillArtwork({ name: 'Unknown Boost', type: 'utility' }),
    TCG_ARTWORK_BY_KEY.tidalSurge
  );
});

test('getTcgSkillMetadata produces Pokemon/TCG header, collector number, rarity symbol, and impact stat', () => {
  const meta = getTcgSkillMetadata({
    id: 'test-1',
    name: 'Black Flame Burst',
    cost: 3,
    effect: '+8 DMG next hit',
    type: 'attack',
    rarity: 'Mythic',
    bonusDamage: 8,
  });

  assert.equal(meta.stageTag, 'ATK');
  assert.equal(meta.typeLabel, 'FIRE');
  assert.equal(meta.moveLabel, 'Strike');
  assert.equal(meta.collectorNumber, '08/15');
  assert.equal(meta.raritySymbol, '✦');
  assert.equal(meta.impactStat, '+8');
  assert.equal(meta.energyOrbCount, 3);
  assert.equal(meta.artworkUrl, TCG_ARTWORK_BY_KEY.blackFlame);
});
