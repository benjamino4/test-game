import {
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CUSTOM_CHARACTER_PRICE,
  CUSTOM_CHARACTER_STAT_POOL,
  DEFAULT_VARIANT_BY_TYPE,
  STARTER_CHARACTER_ID,
  STAT_POINTS_PER_LEVEL,
  XP_PER_LEVEL,
  ZERO_CUSTOM_STATS,
} from '../data/characters';
import {
  Character,
  CharacterCardVariant,
  CharacterProgress,
  GameEngineConfig,
  PlayerStats,
  PrimaryType,
} from '../types';
import { computeMaxHp, DEFAULT_ENGINE_CONFIG } from './battleEngine';

export interface CustomCharacterInput {
  name: string;
  title?: string;
  lore?: string;
  imageUrl: string;
  primaryType: PrimaryType;
  variant: CharacterCardVariant;
  stats?: Partial<PlayerStats>;
}

export const STAT_KEYS: (keyof PlayerStats)[] = [
  'str',
  'agi',
  'wis',
  'vit',
  'cha',
  'luk',
];

export function sumPlayerStats(stats: PlayerStats): number {
  return (
    stats.str + stats.agi + stats.wis + stats.vit + stats.cha + stats.luk
  );
}

export function createInitialCharacterProgress(
  initialLevel = 1
): CharacterProgress {
  const safeLevel = Math.max(1, Math.floor(initialLevel));
  return {
    level: safeLevel,
    xp: 0,
    unspentStatPoints: 0,
    statUpgrades: { ...ZERO_CUSTOM_STATS },
  };
}

export function clampCustomStat(
  value: number,
  poolLimit: number = CUSTOM_CHARACTER_STAT_POOL
): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(poolLimit, Math.round(value)));
}

export function buildCustomStats(
  _primaryType: PrimaryType,
  overrides?: Partial<PlayerStats>,
  poolLimit: number = CUSTOM_CHARACTER_STAT_POOL
): PlayerStats {
  return {
    str: clampCustomStat(overrides?.str ?? ZERO_CUSTOM_STATS.str, poolLimit),
    agi: clampCustomStat(overrides?.agi ?? ZERO_CUSTOM_STATS.agi, poolLimit),
    wis: clampCustomStat(overrides?.wis ?? ZERO_CUSTOM_STATS.wis, poolLimit),
    vit: clampCustomStat(overrides?.vit ?? ZERO_CUSTOM_STATS.vit, poolLimit),
    cha: clampCustomStat(overrides?.cha ?? ZERO_CUSTOM_STATS.cha, poolLimit),
    luk: clampCustomStat(overrides?.luk ?? ZERO_CUSTOM_STATS.luk, poolLimit),
  };
}

export function validateCustomStatAllocation(
  stats: PlayerStats,
  poolLimit: number = CUSTOM_CHARACTER_STAT_POOL
): { ok: true; total: number; remaining: number } | { ok: false; error: string } {
  for (const key of STAT_KEYS) {
    const v = stats[key];
    if (!Number.isFinite(v) || v < 0) {
      return {
        ok: false,
        error: `${key.toUpperCase()} cannot be negative.`,
      };
    }
  }
  const total = sumPlayerStats(stats);
  if (total <= 0) {
    return {
      ok: false,
      error: `Allocate at least 1 stat point from your ${poolLimit}-point pool before forging.`,
    };
  }
  if (total > poolLimit) {
    return {
      ok: false,
      error: `Allocated ${total} points, exceeding the ${poolLimit}-point limit.`,
    };
  }
  return { ok: true, total, remaining: poolLimit - total };
}

export function applyCharacterXpGain(
  progress: CharacterProgress,
  xpGained: number,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG
): { nextProgress: CharacterProgress; levelsGained: number } {
  const safeGain = Math.max(0, Math.round(xpGained));
  const xpThreshold = Math.max(20, Math.round(engineConfig.xpPerLevel || XP_PER_LEVEL));
  const ptsPerLevel = Math.max(
    1,
    Math.round(engineConfig.statPointsPerLevel || STAT_POINTS_PER_LEVEL)
  );
  const totalXp = Math.max(0, progress.xp) + safeGain;
  const levelsGained = Math.floor(totalXp / xpThreshold);
  const nextXp = totalXp % xpThreshold;

  return {
    levelsGained,
    nextProgress: {
      ...progress,
      level: progress.level + levelsGained,
      xp: nextXp,
      unspentStatPoints: progress.unspentStatPoints + levelsGained * ptsPerLevel,
    },
  };
}

export function allocateCharacterStatPoint(params: {
  progress: CharacterProgress;
  statKey: keyof PlayerStats;
  amount?: number;
}):
  | { ok: true; nextProgress: CharacterProgress }
  | { ok: false; error: string } {
  const step = Math.max(1, Math.floor(params.amount ?? 1));
  if (params.progress.unspentStatPoints < step) {
    return {
      ok: false,
      error: 'No unspent stat points available. Level up in battle to earn more!',
    };
  }

  return {
    ok: true,
    nextProgress: {
      ...params.progress,
      unspentStatPoints: params.progress.unspentStatPoints - step,
      statUpgrades: {
        ...params.progress.statUpgrades,
        [params.statKey]: params.progress.statUpgrades[params.statKey] + step,
      },
    },
  };
}

export function mergeCharacterStats(
  baseStats: PlayerStats,
  upgrades?: Partial<PlayerStats> | null
): PlayerStats {
  return {
    str: baseStats.str + (upgrades?.str ?? 0),
    agi: baseStats.agi + (upgrades?.agi ?? 0),
    wis: baseStats.wis + (upgrades?.wis ?? 0),
    vit: baseStats.vit + (upgrades?.vit ?? 0),
    cha: baseStats.cha + (upgrades?.cha ?? 0),
    luk: baseStats.luk + (upgrades?.luk ?? 0),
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
  level?: number;
  idOverride?: string;
  engineConfig?: GameEngineConfig;
}):
  | {
      ok: true;
      character: Character;
      nextCoins: number;
      unspentCustomPoints: number;
    }
  | {
      ok: false;
      error: string;
    } {
  const engine = params.engineConfig ?? DEFAULT_ENGINE_CONFIG;
  const poolLimit = Math.max(
    10,
    Math.round(engine.customStatPool || CUSTOM_CHARACTER_STAT_POOL)
  );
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

  const stats = buildCustomStats(params.input.primaryType, params.input.stats, poolLimit);
  const allocationCheck = validateCustomStatAllocation(stats, poolLimit);
  if (!allocationCheck.ok) {
    return { ok: false, error: allocationCheck.error };
  }

  const variant =
    params.input.variant || DEFAULT_VARIANT_BY_TYPE[params.input.primaryType];
  const trimmedTitle = params.input.title?.trim() || 'Custom Contender';
  const trimmedLore =
    params.input.lore?.trim() ||
    `${trimmedName} entered the Star Stream as a one-of-a-kind custom contender card.`;

  const maxVit = computeMaxHp(stats.vit, engine);
  const character: Character = {
    id: params.idOverride ?? `custom-char-${Date.now()}`,
    name: trimmedName,
    title: trimmedTitle,
    lore: trimmedLore,
    level: Math.max(1, params.level ?? 1),
    primaryType: params.input.primaryType,
    variant,
    price: CUSTOM_CHARACTER_PRICE,
    stats,
    currentVit: maxVit,
    maxVit,
    imageUrl: trimmedImage,
    isCustom: true,
  };

  return {
    ok: true,
    character,
    nextCoins: params.coins - CUSTOM_CHARACTER_PRICE,
    unspentCustomPoints: allocationCheck.remaining,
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
  progressByCharacter?: Record<string, CharacterProgress>;
  storyStatBonuses?: Partial<PlayerStats> | null;
  vitBonusPct?: number;
  profileLevel?: number;
  catalog?: Character[];
  engineConfig?: GameEngineConfig;
}): Character {
  const owned = getAllOwnedCharacters(params);
  const found =
    owned.find((char) => char.id === params.activeCharacterId) ??
    owned[0] ??
    CHARACTER_CATALOG[0];

  const charProgress = params.progressByCharacter?.[found.id];
  const withUpgrades = mergeCharacterStats(found.stats, charProgress?.statUpgrades);
  const baseMergedStats = mergeCharacterStats(withUpgrades, params.storyStatBonuses);
  const vitMultiplier =
    typeof params.vitBonusPct === 'number' && params.vitBonusPct > 0
      ? 1 + params.vitBonusPct / 100
      : 1;
  const mergedStats: PlayerStats = {
    ...baseMergedStats,
    vit: Math.max(1, Math.round(baseMergedStats.vit * vitMultiplier)),
  };
  const resolvedLevel = Math.max(
    1,
    charProgress?.level ?? params.profileLevel ?? found.level ?? 1
  );
  const maxVit = computeMaxHp(
    mergedStats.vit,
    params.engineConfig ?? DEFAULT_ENGINE_CONFIG
  );

  return {
    ...found,
    level: resolvedLevel,
    stats: mergedStats,
    currentVit: maxVit,
    maxVit,
  };
}

export function pickArenaOpponent(
  playerCharacter: Character,
  catalog: Character[] = CHARACTER_CATALOG,
  engineConfig: GameEngineConfig = DEFAULT_ENGINE_CONFIG,
  shatteredNftIds: string[] = []
): Character {
  const isAvailable = (c: Character) =>
    c.id !== playerCharacter.id &&
    c.name !== playerCharacter.name &&
    !shatteredNftIds.includes(c.id);

  const livingPool = catalog.filter(isAvailable);
  let chosen: Character;
  if (livingPool.length > 0) {
    const preferred = livingPool.find((c) => c.id === 'char-shadow-shinobi');
    chosen = preferred ?? livingPool[Math.floor(Math.random() * livingPool.length)];
  } else {
    const fallback =
      catalog.find((c) => c.id !== playerCharacter.id && c.name !== playerCharacter.name) ??
      catalog[0];
    chosen = {
      ...fallback,
      id: `remnant-${fallback.id}-${Date.now()}`,
      name: `${fallback.name} Remnant`,
    };
  }

  const maxVit = computeMaxHp(chosen.stats.vit, engineConfig);
  return { ...chosen, currentVit: maxVit, maxVit };
}
