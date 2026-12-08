import { Character, MonsterTier } from '../types';

export interface ImageAssetSpec {
  id: string;
  fileName: string;
  publicPath: string;
  aspectRatio: string;
  artStyle: string;
  usage: string;
  required: boolean;
}

export const NEBULA_BG_PATH = '/images/nebula-bg.jpg';
export const KNIGHT_ART_PATH = '/images/knight-art.jpg';

const CHARACTER_ART_BY_ID: Record<string, string> = {
  'ply-kaelen-01': '/images/knight-art.jpg',
  'char-crimson-striker': '/images/crimson-striker.jpg',
  'char-shadow-shinobi': '/images/shadow-shinobi.jpg',
  'char-astral-oracle': '/images/astral-oracle.jpg',
  'char-verdant-warden': '/images/verdant-warden.jpg',
  'char-solar-sovereign': '/images/solar-sovereign.jpg',
  'char-velvet-trickster': '/images/velvet-trickster.jpg',
  'char-frost-valkyrie': '/images/frost-valkyrie.jpg',
  'char-obsidian-samurai': '/images/obsidian-samurai.jpg',
};

const MONSTER_ART_BY_TIER: Record<MonsterTier, string> = {
  Common: '/images/monster-common.jpg',
  Rare: '/images/monster-rare.jpg',
  Epic: '/images/monster-epic.jpg',
  Legendary: '/images/monster-legendary.jpg',
  Mythic: '/images/monster-mythic.jpg',
  Normal: '/images/monster-common.jpg',
  Elite: '/images/monster-epic.jpg',
  Boss: '/images/monster-mythic.jpg',
};

export function resolveUserUploadedCharacterArt(
  character: Pick<Character, 'id' | 'imageUrl' | 'isMonster' | 'monsterTier'>
): {
  customUrl: string | null;
  localPublicPath: string | null;
} {
  const trimmed = character.imageUrl?.trim() ?? '';
  if (trimmed) {
    return {
      customUrl: trimmed,
      localPublicPath: null,
    };
  }

  if (character.isMonster) {
    const tier = character.monsterTier ?? 'Common';
    return {
      customUrl: null,
      localPublicPath: MONSTER_ART_BY_TIER[tier] ?? MONSTER_ART_BY_TIER.Common,
    };
  }

  return {
    customUrl: null,
    localPublicPath: CHARACTER_ART_BY_ID[character.id] ?? KNIGHT_ART_PATH,
  };
}

export const USER_IMAGE_ASSET_MANIFEST: ImageAssetSpec[] = [
  {
    id: 'nebula-bg',
    fileName: 'nebula-bg.jpg',
    publicPath: 'public/images/nebula-bg.jpg',
    aspectRatio: '9:16 portrait',
    artStyle: 'Deep cosmic dark-violet nebula sky, rich magenta/cyan stardust clouds, clean vignette edges',
    usage: 'Full-screen Dashboard & Matchmaking backdrop',
    required: true,
  },
  {
    id: 'knight-art',
    fileName: 'knight-art.jpg',
    publicPath: 'public/images/knight-art.jpg',
    aspectRatio: '1:1 square',
    artStyle: 'Vibrant stylized dark-fantasy mobile game character painting (Stray Clash look), armored knight with glowing eyes, clean focal silhouette',
    usage: 'Default Hero Card (Abyssal Knight) top 60% art box',
    required: true,
  },
  {
    id: 'arena-bg',
    fileName: 'arena-bg.jpg',
    publicPath: 'public/images/arena-bg.jpg',
    aspectRatio: '9:16 portrait',
    artStyle: 'Stylized painted dark-violet & gold colosseum duel pit, dramatic rim light, open center floor',
    usage: 'Default PVP Battle Arena floor backdrop (optional)',
    required: false,
  },
  {
    id: 'shadow-shinobi',
    fileName: 'shadow-shinobi.jpg',
    publicPath: 'public/images/shadow-shinobi.jpg',
    aspectRatio: '1:1 square',
    artStyle: 'Vibrant stylized dark-fantasy mobile game art, hooded cyan-blade shinobi on dark violet aura',
    usage: 'Shadow Shinobi opponent/store card portrait (optional)',
    required: false,
  },
];
