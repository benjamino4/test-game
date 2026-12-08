import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTcgSkillMetadata,
  resolveSkillArtwork,
  TCG_ARTWORK_BY_KEY,
} from './skillCardVisuals';
import { STARTER_INVENTORY, DOKKAEBI_PACK_POOL, CURSED_SKILL_CARDS } from '../data/skills';

test('built-in cards resolve to valid TCG artwork asset paths', () => {
  const allCards = [...STARTER_INVENTORY, ...DOKKAEBI_PACK_POOL, ...CURSED_SKILL_CARDS];
  for (const card of allCards) {
    const artwork = resolveSkillArtwork(card);
    assert.ok(typeof artwork === 'string' && artwork.startsWith('/src/assets/images/'));
  }
});

test('resolveSkillArtwork respects admin custom imageUrl and resolves type/cursed fallbacks cleanly', () => {
  assert.equal(
    resolveSkillArtwork({
      name: 'Admin Custom Strike',
      type: 'attack',
      imageUrl: 'https://example.com/custom.png',
    }),
    'https://example.com/custom.png'
  );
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
  assert.equal(
    resolveSkillArtwork({ name: 'Unknown Hex', type: 'attack', isCursed: true }),
    TCG_ARTWORK_BY_KEY.cursedBloodPact
  );
});

test('getTcgSkillMetadata produces header, collector number, rarity symbol, artworkUrl, and impact stat', () => {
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
  assert.equal(meta.artworkUrl, TCG_ARTWORK_BY_KEY.mythicAstral);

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
