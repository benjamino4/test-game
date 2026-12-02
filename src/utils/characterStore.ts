import {
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CUSTOM_CHARACTER_PRICE,
  DEFAULT_VARIANT_BY_TYPE,
  STARTER_CHARACTER_ID,
  STAT_PRESETS_BY_TYPE,
} from '../data/characters';
import {
  Character,
  CharacterCardVariant,
  PlayerStats,
  PrimaryType,
} from '../types';

export interface CustomCharacterInput {
  name: string;
  title?: string;
  lore?: string;
  imageUrl: string;
  primaryType: PrimaryType;
  variant: CharacterCardVariant;
  stats?: Partial<PlayerStats>;
}

export function clampStat(value: number): number {
  if (!Number.isFinite(value)) return 75;
  return Math.max(40, Math.min(99, Math.round(value)));
}

export function buildCustomStats(
  primaryType: PrimaryType,
  overrides?: Partial<PlayerStats>
): PlayerStats {
  const base = STAT_PRESETS_BY_TYPE[primaryType];
  return {
    str: clampStat(overrides?.str ?? base.str),
    agi: clampStat(overrides?.agi ?? base.agi),
    wis: clampStat(overrides?.wis ?? base.wis),
    vit: clampStat(overrides?.vit ?? base.vit),
    cha: clampStat(overrides?.cha ?? base.cha),
    luk: clampStat(overrides?.luk ?? base.luk),
  };
}

export function isValidImageSource(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  );
}

export function purchaseCatalogCharacter(params: {
  coins: number;
  ownedIds: string[];
  characterId: string;
  catalog?: Character[];
}):
  | {
      ok: true;
      character: Character;
      nextCoins: number;
      nextOwnedIds: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const catalog = params.catalog ?? CHARACTER_CATALOG;
  const target = catalog.find((c) => c.id === params.characterId);
  if (!target) {
    return { ok: false, error: 'Character card not found in store.' };
  }

  if (params.ownedIds.includes(target.id)) {
    return { ok: false, error: `${target.name} is already in your collection.` };
  }

  const price = target.price ?? CHARACTER_STORE_PRICE;
  if (params.coins < price) {
    return {
      ok: false,
      error: `Not enough coins. Need ${price} coins to unlock ${target.name}.`,
    };
  }

  return {
    ok: true,
    character: target,
    nextCoins: params.coins - price,
    nextOwnedIds: [...params.ownedIds, target.id],
  };
}

export function createCustomCharacterCard(params: {
  input: CustomCharacterInput;
  coins: number;
  level: number;
  idOverride?: string;
}):
  | {
      ok: true;
      character: Character;
      nextCoins: number;
    }
  | {
      ok: false;
      error: string;
    } {
  const trimmedName = params.input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Please enter a character name.' };
  }
  if (trimmedName.length > 24) {
    return { ok: false, error: 'Character name must be 24 characters or fewer.' };
  }

  const trimmedImage = params.input.imageUrl.trim();
  if (!isValidImageSource(trimmedImage)) {
    return {
      ok: false,
      error: 'Please upload an image or enter a valid image URL (https:// or data:image).',
    };
  }

  if (params.coins < CUSTOM_CHARACTER_PRICE) {
    return {
      ok: false,
      error: `Not enough coins. Custom character cards cost ${CUSTOM_CHARACTER_PRICE} coins.`,
    };
  }

  const stats = buildCustomStats(params.input.primaryType, params.input.stats);
  const variant =
    params.input.variant || DEFAULT_VARIANT_BY_TYPE[params.input.primaryType];
  const trimmedTitle = params.input.title?.trim() || 'Custom Contender';
  const trimmedLore =
    params.input.lore?.trim() ||
    `${trimmedName} entered the Star Stream as a one-of-a-kind custom contender card.`;

  const character: Character = {
    id: params.idOverride ?? `custom-char-${Date.now()}`,
    name: trimmedName,
    title: trimmedTitle,
    lore: trimmedLore,
    level: Math.max(1, params.level),
    primaryType: params.input.primaryType,
    variant,
    price: CUSTOM_CHARACTER_PRICE,
    stats,
    currentVit: stats.vit,
    maxVit: stats.vit,
    imageUrl: trimmedImage,
    isCustom: true,
  };

  return {
    ok: true,
    character,
    nextCoins: params.coins - CUSTOM_CHARACTER_PRICE,
  };
}

export function getAllOwnedCharacters(params: {
  ownedIds: string[];
  customCharacters: Character[];
  catalog?: Character[];
}): Character[] {
  const catalog = params.catalog ?? CHARACTER_CATALOG;
  const catalogOwned = catalog.filter(
    (char) => char.id === STARTER_CHARACTER_ID || params.ownedIds.includes(char.id)
  );
  return [...params.customCharacters, ...catalogOwned];
}

export function resolveActiveCharacter(params: {
  activeCharacterId: string;
  ownedIds: string[];
  customCharacters: Character[];
  profileLevel: number;
  catalog?: Character[];
}): Character {
  const owned = getAllOwnedCharacters(params);
  const found =
    owned.find((char) => char.id === params.activeCharacterId) ??
    owned[0] ??
    CHARACTER_CATALOG[0];

  return {
    ...found,
    level: Math.max(1, params.profileLevel),
    currentVit: found.maxVit,
  };
}

export function pickArenaOpponent(
  playerCharacter: Character,
  catalog: Character[] = CHARACTER_CATALOG
): Character {
  const preferred = catalog.find((c) => c.id === 'char-shadow-shinobi');
  if (
    preferred &&
    preferred.id !== playerCharacter.id &&
    preferred.name !== playerCharacter.name
  ) {
    return { ...preferred, currentVit: preferred.maxVit };
  }
  const fallback =
    catalog.find(
      (c) => c.id !== playerCharacter.id && c.name !== playerCharacter.name
    ) ?? catalog[0];
  return { ...fallback, currentVit: fallback.maxVit };
}
