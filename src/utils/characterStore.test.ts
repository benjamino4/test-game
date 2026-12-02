import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CUSTOM_CHARACTER_PRICE,
  STARTER_CHARACTER_ID,
} from '../data/characters';
import {
  createCustomCharacterCard,
  getAllOwnedCharacters,
  pickArenaOpponent,
  purchaseCatalogCharacter,
  resolveActiveCharacter,
} from './characterStore';

test('character catalog includes 9 distinct character cards priced at 10 coins for store items', () => {
  assert.equal(CHARACTER_CATALOG.length, 9);
  const purchasable = CHARACTER_CATALOG.filter((c) => c.id !== STARTER_CHARACTER_ID);
  assert.equal(purchasable.length, 8);
  for (const char of purchasable) {
    assert.equal(char.price, CHARACTER_STORE_PRICE);
    assert.equal(char.price, 10);
    assert.ok(char.imageUrl && char.imageUrl.length > 0);
  }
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

test('createCustomCharacterCard validates name and image, deducts 10 coins, and creates unique custom card', () => {
  const missingName = createCustomCharacterCard({
    coins: 50,
    level: 4,
    input: {
      name: '   ',
      imageUrl: 'data:image/jpeg;base64,abc',
      primaryType: 'WIS',
      variant: 'violet',
    },
  });
  assert.equal(missingName.ok, false);

  const invalidImage = createCustomCharacterCard({
    coins: 50,
    level: 4,
    input: {
      name: 'Custom Hero',
      imageUrl: 'javascript:alert(1)',
      primaryType: 'WIS',
      variant: 'violet',
    },
  });
  assert.equal(invalidImage.ok, false);

  const created = createCustomCharacterCard({
    coins: 50,
    level: 7,
    idOverride: 'custom-hero-1',
    input: {
      name: 'Solar Nomad',
      title: 'Wandering Eclipse',
      imageUrl: 'https://example.com/nomad.png',
      primaryType: 'CHA',
      variant: 'solar',
      stats: { cha: 99, str: 85 },
    },
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.nextCoins, 50 - CUSTOM_CHARACTER_PRICE);
    assert.equal(created.nextCoins, 40);
    assert.equal(created.character.id, 'custom-hero-1');
    assert.equal(created.character.isCustom, true);
    assert.equal(created.character.variant, 'solar');
    assert.equal(created.character.stats.cha, 99);
    assert.equal(created.character.stats.str, 85);
    assert.equal(created.character.level, 7);
  }
});

test('resolveActiveCharacter and pickArenaOpponent resolve custom cards and avoid mirror matches', () => {
  const custom = createCustomCharacterCard({
    coins: 100,
    level: 5,
    idOverride: 'custom-1',
    input: {
      name: 'Prism Mage',
      imageUrl: 'data:image/png;base64,xyz',
      primaryType: 'WIS',
      variant: 'prismatic',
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
    profileLevel: 12,
  });
  assert.equal(active.name, 'Prism Mage');
  assert.equal(active.level, 12);

  const shinobi = CHARACTER_CATALOG.find((c) => c.id === 'char-shadow-shinobi')!;
  const opponentVsShinobi = pickArenaOpponent(shinobi);
  assert.notEqual(opponentVsShinobi.id, shinobi.id);
});
