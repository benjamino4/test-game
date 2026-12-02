import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMaxHpFromVit,
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CUSTOM_CHARACTER_PRICE,
  CUSTOM_CHARACTER_STAT_POOL,
  DEFAULT_REGULAR_STATS,
  STARTER_CHARACTER_ID,
  STAT_POINTS_PER_LEVEL,
} from '../data/characters';
import {
  allocateCharacterStatPoint,
  applyCharacterXpGain,
  createCustomCharacterCard,
  createInitialCharacterProgress,
  getAllOwnedCharacters,
  pickArenaOpponent,
  purchaseCatalogCharacter,
  resolveActiveCharacter,
  sumPlayerStats,
} from './characterStore';

test('starter character defaults to Level 1 with all stats at 10, while store cards start Lv. 1 with unique slightly higher stats', () => {
  assert.equal(CHARACTER_CATALOG.length, 9);
  const starter = CHARACTER_CATALOG.find((c) => c.id === STARTER_CHARACTER_ID)!;
  assert.equal(starter.level, 1);
  assert.deepEqual(starter.stats, DEFAULT_REGULAR_STATS);
  const starterTotal = sumPlayerStats(starter.stats);
  assert.equal(starterTotal, 60);

  const purchasable = CHARACTER_CATALOG.filter((c) => c.id !== STARTER_CHARACTER_ID);
  assert.equal(purchasable.length, 8);
  const statSignatures = new Set<string>();
  for (const char of purchasable) {
    assert.equal(char.level, 1);
    assert.equal(char.price, CHARACTER_STORE_PRICE);
    assert.equal(char.price, 10);
    assert.ok(char.imageUrl && char.imageUrl.length > 0);
    const total = sumPlayerStats(char.stats);
    assert.ok(
      total > starterTotal && total <= CUSTOM_CHARACTER_STAT_POOL,
      `${char.name} total ${total} should be slightly higher than ${starterTotal}`
    );
    statSignatures.add(JSON.stringify(char.stats));
  }
  assert.equal(statSignatures.size, purchasable.length);
});

test('purchaseCatalogCharacter deducts 10 coins, unlocks character, and rejects duplicates or insufficient coins', () => {
  const res = purchaseCatalogCharacter({
    coins: 120,
    ownedIds: [STARTER_CHARACTER_ID],
    characterId: 'char-astral-oracle',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.nextCoins, 110);
    assert.equal(res.character.name, 'Astral Oracle');
    assert.ok(res.nextOwnedIds.includes('char-astral-oracle'));
  }

  const dup = purchaseCatalogCharacter({
    coins: 110,
    ownedIds: [STARTER_CHARACTER_ID, 'char-astral-oracle'],
    characterId: 'char-astral-oracle',
  });
  assert.equal(dup.ok, false);

  const broke = purchaseCatalogCharacter({
    coins: 5,
    ownedIds: [STARTER_CHARACTER_ID],
    characterId: 'char-solar-sovereign',
  });
  assert.equal(broke.ok, false);
});

test('createCustomCharacterCard starts from 0 stats, enforces 78-point pool, and creates Lv. 1 custom card', () => {
  const zeroStats = createCustomCharacterCard({
    coins: 50,
    level: 1,
    input: {
      name: 'Empty Stats Hero',
      imageUrl: 'data:image/jpeg;base64,abc',
      primaryType: 'STR',
      variant: 'crimson',
      stats: { str: 0, agi: 0, wis: 0, vit: 0, cha: 0, luk: 0 },
    },
  });
  assert.equal(zeroStats.ok, false);

  const overPool = createCustomCharacterCard({
    coins: 50,
    level: 1,
    input: {
      name: 'Over Budget Hero',
      imageUrl: 'data:image/jpeg;base64,abc',
      primaryType: 'STR',
      variant: 'crimson',
      stats: { str: 30, agi: 20, wis: 10, vit: 10, cha: 10, luk: 10 },
    },
  });
  assert.equal(overPool.ok, false);

  const created = createCustomCharacterCard({
    coins: 50,
    level: 1,
    idOverride: 'custom-hero-1',
    input: {
      name: 'Solar Nomad',
      title: 'Wandering Eclipse',
      imageUrl: 'https://example.com/nomad.png',
      primaryType: 'CHA',
      variant: 'solar',
      stats: { str: 12, agi: 12, wis: 10, vit: 14, cha: 20, luk: 10 },
    },
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.nextCoins, 50 - CUSTOM_CHARACTER_PRICE);
    assert.equal(created.character.id, 'custom-hero-1');
    assert.equal(created.character.isCustom, true);
    assert.equal(created.character.level, 1);
    assert.equal(sumPlayerStats(created.character.stats), CUSTOM_CHARACTER_STAT_POOL);
    assert.equal(created.unspentCustomPoints, 0);
    assert.equal(created.character.maxVit, calculateMaxHpFromVit(14));
  }
});

test('level up awards stat points and player can allocate them onto any stat for regular, store, and custom cards', () => {
  const initial = createInitialCharacterProgress(1);
  assert.equal(initial.level, 1);
  assert.equal(initial.unspentStatPoints, 0);

  const leveled = applyCharacterXpGain(initial, 120);
  assert.equal(leveled.levelsGained, 1);
  assert.equal(leveled.nextProgress.level, 2);
  assert.equal(leveled.nextProgress.xp, 20);
  assert.equal(leveled.nextProgress.unspentStatPoints, STAT_POINTS_PER_LEVEL);

  const up1 = allocateCharacterStatPoint({
    progress: leveled.nextProgress,
    statKey: 'str',
    amount: 2,
  });
  assert.equal(up1.ok, true);
  if (!up1.ok) return;
  assert.equal(up1.nextProgress.unspentStatPoints, 3);
  assert.equal(up1.nextProgress.statUpgrades.str, 2);

  const up2 = allocateCharacterStatPoint({
    progress: up1.nextProgress,
    statKey: 'vit',
    amount: 3,
  });
  assert.equal(up2.ok, true);
  if (!up2.ok) return;
  assert.equal(up2.nextProgress.unspentStatPoints, 0);

  const empty = allocateCharacterStatPoint({
    progress: up2.nextProgress,
    statKey: 'agi',
    amount: 1,
  });
  assert.equal(empty.ok, false);

  const resolved = resolveActiveCharacter({
    activeCharacterId: STARTER_CHARACTER_ID,
    ownedIds: [STARTER_CHARACTER_ID],
    customCharacters: [],
    progressByCharacter: {
      [STARTER_CHARACTER_ID]: up2.nextProgress,
    },
  });
  assert.equal(resolved.level, 2);
  assert.equal(resolved.stats.str, 12);
  assert.equal(resolved.stats.vit, 13);
  assert.equal(resolved.maxVit, calculateMaxHpFromVit(13));
});

test('resolveActiveCharacter and pickArenaOpponent resolve custom cards and avoid mirror matches', () => {
  const custom = createCustomCharacterCard({
    coins: 100,
    level: 1,
    idOverride: 'custom-1',
    input: {
      name: 'Prism Mage',
      imageUrl: 'data:image/png;base64,xyz',
      primaryType: 'WIS',
      variant: 'prismatic',
      stats: { str: 8, agi: 12, wis: 24, vit: 12, cha: 12, luk: 10 },
    },
  });
  assert.equal(custom.ok, true);
  if (!custom.ok) return;

  const owned = getAllOwnedCharacters({
    ownedIds: [STARTER_CHARACTER_ID, 'char-shadow-shinobi'],
    customCharacters: [custom.character],
  });
  assert.equal(owned.length, 3);

  const active = resolveActiveCharacter({
    activeCharacterId: 'custom-1',
    ownedIds: [STARTER_CHARACTER_ID, 'char-shadow-shinobi'],
    customCharacters: [custom.character],
    progressByCharacter: {
      'custom-1': {
        level: 3,
        xp: 40,
        unspentStatPoints: 4,
        statUpgrades: { str: 0, agi: 1, wis: 5, vit: 0, cha: 0, luk: 0 },
      },
    },
  });
  assert.equal(active.name, 'Prism Mage');
  assert.equal(active.level, 3);
  assert.equal(active.stats.wis, 29);

  const shinobi = CHARACTER_CATALOG.find((c) => c.id === 'char-shadow-shinobi')!;
  const opponentVsShinobi = pickArenaOpponent(shinobi);
  assert.notEqual(opponentVsShinobi.id, shinobi.id);
});
