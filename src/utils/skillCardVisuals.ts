import { SkillCardData, SkillType } from '../types';

export const TCG_ARTWORK_BY_KEY = {
  crimsonCleave: '/src/assets/images/tcg_art_crimson_cleave_1796181792617.jpg',
  blackFlame: '/src/assets/images/tcg_art_black_flame_1796181792896.jpg',
  ironBulwark: '/src/assets/images/tcg_art_iron_bulwark_1796181794350.jpg',
  aegisWard: '/src/assets/images/tcg_art_aegis_ward_1796181794633.jpg',
  tidalSurge: '/src/assets/images/tcg_art_tidal_surge_1796181794936.jpg',
  lightningOverdrive: '/src/assets/images/tcg_art_lightning_overdrive_1796181794961.jpg',
} as const;

const ARTWORK_BY_CARD_NAME: Record<string, string> = {
  'Breaker Cleave': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Crimson Slash': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Riptide Edge': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Phantom Kunai': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Black Flame Burst': TCG_ARTWORK_BY_KEY.blackFlame,
  'Phantom Fang': TCG_ARTWORK_BY_KEY.blackFlame,
  'Iron Bulwark': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Obsidian Bastion': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Smoke Veil': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Abyssal Ward': TCG_ARTWORK_BY_KEY.aegisWard,
  'Fourth Wall Aegis': TCG_ARTWORK_BY_KEY.aegisWard,
  'Aegis of Judgment': TCG_ARTWORK_BY_KEY.aegisWard,
  'Tidal Surge': TCG_ARTWORK_BY_KEY.tidalSurge,
  'Way of the Wind': TCG_ARTWORK_BY_KEY.tidalSurge,
  'Electrification': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Soul Overdrive': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Starlight Resonance': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Shadow Reflex': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  // 10 Monster-Exclusive Skill Cards
  'Mire Snare': '/src/assets/images/monster_bogmaw_stalker_1796183378823.jpg',
  'Root Crusher': '/src/assets/images/monster_bogmaw_stalker_1796183378823.jpg',
  'Abyssal Grasp': '/src/assets/images/monster_tide_kraken_1796183379271.jpg',
  'Maelstrom Veil': TCG_ARTWORK_BY_KEY.tidalSurge,
  'Triple Fang Rend': '/src/assets/images/monster_rift_chimera_1796183379872.jpg',
  'Phase Pounce': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Soul Harvest': '/src/assets/images/monster_sovereign_lich_1796183381189.jpg',
  'Phylactery Ward': TCG_ARTWORK_BY_KEY.aegisWard,
  'Apocalypse Breath': TCG_ARTWORK_BY_KEY.blackFlame,
  'Dragonscale Bastion': TCG_ARTWORK_BY_KEY.ironBulwark,
};

const COLLECTOR_NUMBER_BY_NAME: Record<string, string> = {
  'Breaker Cleave': '01/15',
  'Tidal Surge': '02/15',
  'Iron Bulwark': '03/15',
  'Crimson Slash': '04/15',
  'Abyssal Ward': '05/15',
  'Soul Overdrive': '06/15',
  'Riptide Edge': '07/15',
  'Black Flame Burst': '08/15',
  'Fourth Wall Aegis': '09/15',
  'Electrification': '10/15',
  'Way of the Wind': '11/15',
  'Aegis of Judgment': '12/15',
  'Phantom Fang': '13/15',
  'Starlight Resonance': '14/15',
  'Obsidian Bastion': '15/15',
  'Mire Snare': 'M01/10',
  'Root Crusher': 'M02/10',
  'Abyssal Grasp': 'M03/10',
  'Maelstrom Veil': 'M04/10',
  'Triple Fang Rend': 'M05/10',
  'Phase Pounce': 'M06/10',
  'Soul Harvest': 'M07/10',
  'Phylactery Ward': 'M08/10',
  'Apocalypse Breath': 'M09/10',
  'Dragonscale Bastion': 'M10/10',
};

export interface TcgSkillMetadata {
  artworkUrl: string;
  stageTag: 'ATK' | 'DEF' | 'SPL';
  typeLabel: string;
  collectorNumber: string;
  raritySymbol: '●' | '◆' | '★' | '✦';
  rarityLabel: string;
  moveLabel: string;
  impactStat: string;
  energyOrbCount: number;
  isMonsterExclusive: boolean;
}

export function resolveSkillArtwork(skill: Pick<SkillCardData, 'name' | 'type'>): string {
  const byName = ARTWORK_BY_CARD_NAME[skill.name];
  if (byName) return byName;

  if (skill.type === 'attack') return TCG_ARTWORK_BY_KEY.crimsonCleave;
  if (skill.type === 'guard') return TCG_ARTWORK_BY_KEY.aegisWard;
  return TCG_ARTWORK_BY_KEY.tidalSurge;
}

export function getRaritySymbol(rarity?: string): '●' | '◆' | '★' | '✦' {
  if (rarity === 'Mythic') return '✦';
  if (rarity === 'Epic') return '★';
  if (rarity === 'Rare') return '◆';
  return '●';
}

export function getStageTag(type: SkillType): 'ATK' | 'DEF' | 'SPL' {
  if (type === 'attack') return 'ATK';
  if (type === 'guard') return 'DEF';
  return 'SPL';
}

export function getTypeLabel(type: SkillType): string {
  if (type === 'attack') return 'FIRE';
  if (type === 'guard') return 'AEGIS';
  return 'SURGE';
}

export function extractImpactStat(skill: Pick<SkillCardData, 'type' | 'bonusDamage' | 'bonusBlock' | 'effect'>): string {
  if (typeof skill.bonusDamage === 'number' && skill.bonusDamage > 0) {
    return `+${skill.bonusDamage}`;
  }
  if (typeof skill.bonusBlock === 'number' && skill.bonusBlock > 0) {
    return `+${skill.bonusBlock}`;
  }
  const match = skill.effect.match(/\+\s*(\d+)/);
  if (match) {
    return `+${match[1]}`;
  }
  return skill.type === 'guard' ? 'DEF' : 'ATK';
}

export function getMoveLabel(type: SkillType): string {
  if (type === 'attack') return 'Strike';
  if (type === 'guard') return 'Guard';
  return 'Surge';
}

export function getTcgSkillMetadata(skill: SkillCardData): TcgSkillMetadata {
  const rawCost = typeof skill.cost === 'number' ? skill.cost : 1;
  const energyOrbCount = Math.max(1, Math.min(3, Math.round(rawCost)));
  const rarityLabel = skill.rarity ?? 'Common';

  return {
    artworkUrl: resolveSkillArtwork(skill),
    stageTag: getStageTag(skill.type),
    typeLabel: skill.isMonsterExclusive ? 'MONSTER EX' : getTypeLabel(skill.type),
    collectorNumber: COLLECTOR_NUMBER_BY_NAME[skill.name] ?? 'EX/15',
    raritySymbol: getRaritySymbol(rarityLabel),
    rarityLabel,
    moveLabel: getMoveLabel(skill.type),
    impactStat: extractImpactStat(skill),
    energyOrbCount,
    isMonsterExclusive: Boolean(skill.isMonsterExclusive),
  };
}
