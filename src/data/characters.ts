import { Character, CharacterCardVariant, PlayerStats, PrimaryType } from '../types';

export const CHARACTER_STORE_PRICE = 10;
export const CUSTOM_CHARACTER_PRICE = 10;
export const STARTER_CHARACTER_ID = 'ply-kaelen-01';

export interface VariantVisualConfig {
  id: CharacterCardVariant;
  label: string;
  glow: string;
  tintOverlay: string;
  statAccentClass: string;
  badgeTextClass: string;
  borderAccentClass: string;
}

export const CHARACTER_VARIANT_STYLES: Record<CharacterCardVariant, VariantVisualConfig> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    glow: 'rgba(220, 38, 38, 0.58)',
    tintOverlay: 'linear-gradient(145deg, rgba(24,24,27,0.35), rgba(220,38,38,0.18))',
    statAccentClass: 'text-red-400',
    badgeTextClass: 'text-red-300',
    borderAccentClass: 'border-red-400/35',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson',
    glow: 'rgba(239, 68, 68, 0.65)',
    tintOverlay: 'linear-gradient(145deg, rgba(220,38,38,0.34), rgba(153,27,27,0.28))',
    statAccentClass: 'text-rose-400',
    badgeTextClass: 'text-rose-300',
    borderAccentClass: 'border-rose-400/40',
  },
  azure: {
    id: 'azure',
    label: 'Azure',
    glow: 'rgba(56, 189, 248, 0.6)',
    tintOverlay: 'linear-gradient(145deg, rgba(56,189,248,0.32), rgba(14,116,144,0.28))',
    statAccentClass: 'text-sky-300',
    badgeTextClass: 'text-sky-300',
    borderAccentClass: 'border-sky-400/40',
  },
  violet: {
    id: 'violet',
    label: 'Astral',
    glow: 'rgba(168, 85, 247, 0.62)',
    tintOverlay: 'linear-gradient(145deg, rgba(168,85,247,0.36), rgba(76,29,149,0.3))',
    statAccentClass: 'text-purple-300',
    badgeTextClass: 'text-purple-300',
    borderAccentClass: 'border-purple-400/40',
  },
  emerald: {
    id: 'emerald',
    label: 'Verdant',
    glow: 'rgba(16, 185, 129, 0.6)',
    tintOverlay: 'linear-gradient(145deg, rgba(16,185,129,0.32), rgba(6,78,59,0.28))',
    statAccentClass: 'text-emerald-300',
    badgeTextClass: 'text-emerald-300',
    borderAccentClass: 'border-emerald-400/40',
  },
  solar: {
    id: 'solar',
    label: 'Solar',
    glow: 'rgba(245, 158, 11, 0.65)',
    tintOverlay: 'linear-gradient(145deg, rgba(251,191,36,0.35), rgba(180,83,9,0.28))',
    statAccentClass: 'text-amber-300',
    badgeTextClass: 'text-amber-300',
    borderAccentClass: 'border-amber-400/45',
  },
  rose: {
    id: 'rose',
    label: 'Velvet',
    glow: 'rgba(236, 72, 153, 0.62)',
    tintOverlay: 'linear-gradient(145deg, rgba(236,72,153,0.34), rgba(131,24,67,0.28))',
    statAccentClass: 'text-pink-300',
    badgeTextClass: 'text-pink-300',
    borderAccentClass: 'border-pink-400/40',
  },
  prismatic: {
    id: 'prismatic',
    label: 'Prismatic',
    glow: 'rgba(244, 114, 182, 0.65)',
    tintOverlay:
      'linear-gradient(135deg, rgba(56,189,248,0.28), rgba(168,85,247,0.26) 50%, rgba(251,191,36,0.28))',
    statAccentClass: 'text-cyan-300',
    badgeTextClass: 'text-amber-200',
    borderAccentClass: 'border-cyan-300/45',
  },
};

export const DEFAULT_VARIANT_BY_TYPE: Record<PrimaryType, CharacterCardVariant> = {
  STR: 'obsidian',
  AGI: 'azure',
  WIS: 'violet',
  VIT: 'emerald',
  CHA: 'solar',
  LUK: 'rose',
};

export const DEFAULT_REGULAR_STATS: PlayerStats = {
  str: 10,
  agi: 10,
  wis: 10,
  vit: 10,
  cha: 10,
  luk: 10,
};

export const ZERO_CUSTOM_STATS: PlayerStats = {
  str: 0,
  agi: 0,
  wis: 0,
  vit: 0,
  cha: 0,
  luk: 0,
};

export const CUSTOM_CHARACTER_STAT_POOL = 78;
export const STAT_POINTS_PER_LEVEL = 5;
export const XP_PER_LEVEL = 100;

export function calculateMaxHpFromVit(vit: number): number {
  const safeVit = Number.isFinite(vit) ? Math.max(0, Math.round(vit)) : 10;
  return Math.max(1, safeVit);
}

export const STAT_PRESETS_BY_TYPE: Record<PrimaryType, PlayerStats> = {
  STR: { str: 20, agi: 12, wis: 10, vit: 14, cha: 10, luk: 12 },
  AGI: { str: 12, agi: 20, wis: 12, vit: 11, cha: 10, luk: 13 },
  WIS: { str: 10, agi: 12, wis: 20, vit: 12, cha: 12, luk: 12 },
  VIT: { str: 14, agi: 10, wis: 11, vit: 21, cha: 11, luk: 11 },
  CHA: { str: 12, agi: 11, wis: 13, vit: 12, cha: 20, luk: 10 },
  LUK: { str: 11, agi: 14, wis: 11, vit: 10, cha: 12, luk: 20 },
};

export const CHARACTER_CATALOG: Character[] = [
  {
    id: STARTER_CHARACTER_ID,
    name: 'Abyssal Knight',
    title: 'Vanguard of the Rift',
    level: 1,
    primaryType: 'STR',
    variant: 'obsidian',
    price: 0,
    stats: { ...DEFAULT_REGULAR_STATS },
    currentVit: calculateMaxHpFromVit(DEFAULT_REGULAR_STATS.vit),
    maxVit: calculateMaxHpFromVit(DEFAULT_REGULAR_STATS.vit),
    imageUrl:
      '/assets/aistudio/Dark_fantasy_character_portrait_glowing_red_eyes_wearing_a_h_e6a7beac.jpg',
    lore: 'Forged inside the sunken abyssal rift, Kaelen begins at Level 1 with balanced base attributes ready for growth.',
  },
  {
    id: 'char-crimson-striker',
    name: 'Crimson Striker',
    title: 'Flameblade Duelist',
    level: 1,
    primaryType: 'STR',
    variant: 'crimson',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 16, agi: 13, wis: 8, vit: 13, cha: 9, luk: 11 },
    currentVit: calculateMaxHpFromVit(13),
    maxVit: calculateMaxHpFromVit(13),
    imageUrl: '/src/assets/images/tide_striker_crimson_1795949966786.jpg',
    lore: 'Swinging an ember-tempered greatsword, she overwhelms guarded stances with blazing momentum.',
  },
  {
    id: 'char-shadow-shinobi',
    name: 'Shadow Shinobi',
    title: 'Cyan Mirage Blade',
    level: 1,
    primaryType: 'AGI',
    variant: 'azure',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 11, agi: 17, wis: 11, vit: 10, cha: 10, luk: 14 },
    currentVit: calculateMaxHpFromVit(10),
    maxVit: calculateMaxHpFromVit(10),
    imageUrl: '/src/assets/images/tide_phantom_cyan_1795949967159.jpg',
    lore: 'Strikes out of silent midnight mist before an opponent even registers the glint of her edge.',
  },
  {
    id: 'char-astral-oracle',
    name: 'Astral Oracle',
    title: 'Star-Charted Seer',
    level: 1,
    primaryType: 'WIS',
    variant: 'violet',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 8, agi: 11, wis: 17, vit: 11, cha: 12, luk: 12 },
    currentVit: calculateMaxHpFromVit(11),
    maxVit: calculateMaxHpFromVit(11),
    imageUrl: '/src/assets/images/char_astral_oracle_1796182354672.jpg',
    lore: 'Reads constellation trajectories inside spinning astrolabes to bend scenario probability.',
  },
  {
    id: 'char-verdant-warden',
    name: 'Verdant Warden',
    title: 'Elder Grove Colossus',
    level: 1,
    primaryType: 'VIT',
    variant: 'emerald',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 14, agi: 8, wis: 10, vit: 18, cha: 9, luk: 10 },
    currentVit: calculateMaxHpFromVit(18),
    maxVit: calculateMaxHpFromVit(18),
    imageUrl: '/src/assets/images/char_verdant_warden_1796182355357.jpg',
    lore: 'Ancient stone plates bound with living runes absorb shockwaves like an unyielding mountain.',
  },
  {
    id: 'char-solar-sovereign',
    name: 'Solar Sovereign',
    title: 'Radiant Cathedral Marshal',
    level: 1,
    primaryType: 'CHA',
    variant: 'solar',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 12, agi: 10, wis: 12, vit: 13, cha: 17, luk: 10 },
    currentVit: calculateMaxHpFromVit(13),
    maxVit: calculateMaxHpFromVit(13),
    imageUrl: '/src/assets/images/char_solar_sovereign_1796182355583.jpg',
    lore: 'Crowned in solar flare steel, her presence rallies allied stigmas and sears dark shields.',
  },
  {
    id: 'char-velvet-trickster',
    name: 'Velvet Trickster',
    title: 'Porcelain Phantom',
    level: 1,
    primaryType: 'LUK',
    variant: 'rose',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 10, agi: 15, wis: 11, vit: 9, cha: 13, luk: 17 },
    currentVit: calculateMaxHpFromVit(9),
    maxVit: calculateMaxHpFromVit(9),
    imageUrl: '/src/assets/images/char_velvet_trickster_1796182356854.jpg',
    lore: 'Turns every duel into a rigged deck of glowing illusions, stacking fatal critical odds.',
  },
  {
    id: 'char-frost-valkyrie',
    name: 'Frost Valkyrie',
    title: 'Aurora Glacial Spear',
    level: 1,
    primaryType: 'WIS',
    variant: 'azure',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 12, agi: 13, wis: 16, vit: 12, cha: 10, luk: 9 },
    currentVit: calculateMaxHpFromVit(12),
    maxVit: calculateMaxHpFromVit(12),
    imageUrl: '/src/assets/images/char_frost_valkyrie_1796182357528.jpg',
    imageScale: 1.12,
    lore: 'Carries winter storms on her halberd tip, crystallizing enemy guard windows into brittle ice.',
  },
  {
    id: 'char-obsidian-samurai',
    name: 'Obsidian Samurai',
    title: 'Oni Spirit Ronin',
    level: 1,
    primaryType: 'STR',
    variant: 'prismatic',
    price: CHARACTER_STORE_PRICE,
    stats: { str: 16, agi: 14, wis: 9, vit: 12, cha: 10, luk: 12 },
    currentVit: calculateMaxHpFromVit(12),
    maxVit: calculateMaxHpFromVit(12),
    imageUrl: '/src/assets/images/char_obsidian_samurai_1796182357392.jpg',
    lore: 'An oni-masked blade master wielding spectral cyan steel forged amid falling embers.',
  },
];
