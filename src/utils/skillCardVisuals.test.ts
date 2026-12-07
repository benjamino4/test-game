import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTcgSkillMetadata,
  resolveSkillArtMotif,
  resolveSkillArtwork,
} from './skillCardVisuals';
import { STARTER_INVENTORY, DOKKAEBI_PACK_POOL, CURSED_SKILL_CARDS } from '../data/skills';

test('built-in cards use lightweight SVG motifs without heavy generated raster image paths', () => {
  const allCards = [...STARTER_INVENTORY, ...DOKKAEBI_PACK_POOL, ...CURSED_SKILL_CARDS];
  for (const card of allCards) {
    assert.equal(resolveSkillArtwork(card), '');
    const motif = resolveSkillArtMotif(card);
    assert.ok(typeof motif === 'string' && motif.length > 0);
  }
});

test('resolveSkillArtwork respects admin custom imageUrl and resolves motif fallbacks cleanly', () => {
  assert.equal(
    resolveSkillArtwork({
      name: 'Admin Custom Strike',
      type: 'attack',
      imageUrl: 'https://example.com/custom.png',
    }),
    'https://example.com/custom.png'
  );
  assert.equal(
    resolveSkillArtMotif({ name: 'Unknown Slash', type: 'attack' }),
    'crimsonCleave'
  );
  assert.equal(
    resolveSkillArtMotif({ name: 'Unknown Shield', type: 'guard' }),
    'aegisWard'
  );
  assert.equal(
    resolveSkillArtMotif({ name: 'Unknown Boost', type: 'utility' }),
    'tidalSurge'
  );
  assert.equal(
    resolveSkillArtMotif({ name: 'Unknown Hex', type: 'attack', isCursed: true }),
    'cursedBloodPact'
  );
});

test('getTcgSkillMetadata produces header, collector number, rarity symbol, SVG motif, and impact stat', () => {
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
  assert.equal(meta.artworkUrl, '');
  assert.equal(meta.artMotif, 'blackFlame');

  const customCatMeta = getTcgSkillMetadata({
    id: 'test-2',
    name: 'Crimson Fang',
    effect: '+9 DMG',
    type: 'attack',
    rarity: 'Rare',
    category: 'Blood Arts',
  });
  assert.equal(customCatMeta.typeLabel, 'BLOOD ARTS');
});
