import { SkillCardData, SkillType } from '../types';

export const TCG_ARTWORK_BY_KEY = {
  crimsonCleave: '/src/assets/images/fable_kings_execution_art_1796221788470.jpg',
  blackFlame: '/src/assets/images/avatar_rival_1796384470263.jpg',
  ironBulwark: '/src/assets/images/knight_art_1796384469900.jpg',
  aegisWard: '/src/assets/images/fable_omniscient_bookmark_art_1796221789549.jpg',
  tidalSurge: '/src/assets/images/avatar_mage_1796384470072.jpg',
  lightningOverdrive: '/src/assets/images/avatar_player_1796384468850.jpg',
  cursedBloodPact: '/src/assets/images/dungeon_bg_1796384469343.jpg',
  cursedSoulSiphon: '/src/assets/images/avatar_mage_1796384470072.jpg',
  mythicAstral: '/src/assets/images/fable_omniscient_bookmark_art_1796221789549.jpg',
  rareAzure: '/src/assets/images/avatar_rival_1796384470263.jpg',
} as const;

export const PVP_RADAR_BG_URL =
  '/src/assets/images/dungeon_bg_1796384469343.jpg';

const ARTWORK_BY_CARD_NAME: Record<string, string> = {
  'Breaker Cleave': TCG_ARTWORK_BY_KEY.rareAzure,
  'Crimson Slash': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Riptide Edge': TCG_ARTWORK_BY_KEY.blackFlame,
  'Phantom Kunai': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Black Flame Burst': TCG_ARTWORK_BY_KEY.mythicAstral,
  'Phantom Fang': TCG_ARTWORK_BY_KEY.blackFlame,
  'Iron Bulwark': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Obsidian Bastion': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Smoke Veil': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Abyssal Ward': TCG_ARTWORK_BY_KEY.aegisWard,
  'Fourth Wall Aegis': TCG_ARTWORK_BY_KEY.mythicAstral,
  'Aegis of Judgment': TCG_ARTWORK_BY_KEY.aegisWard,
  'Tidal Surge': TCG_ARTWORK_BY_KEY.tidalSurge,
  'Way of the Wind': TCG_ARTWORK_BY_KEY.rareAzure,
  'Electrification': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Soul Overdrive': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Starlight Resonance': TCG_ARTWORK_BY_KEY.rareAzure,
  'Shadow Reflex': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  // 10 Monster-Exclusive Skill Cards
  'Mire Snare': TCG_ARTWORK_BY_KEY.cursedBloodPact,
  'Root Crusher': TCG_ARTWORK_BY_KEY.ironBulwark,
  'Abyssal Grasp': TCG_ARTWORK_BY_KEY.cursedSoulSiphon,
  'Maelstrom Veil': TCG_ARTWORK_BY_KEY.tidalSurge,
  'Triple Fang Rend': TCG_ARTWORK_BY_KEY.crimsonCleave,
  'Phase Pounce': TCG_ARTWORK_BY_KEY.lightningOverdrive,
  'Soul Harvest': TCG_ARTWORK_BY_KEY.cursedSoulSiphon,
  'Phylactery Ward': TCG_ARTWORK_BY_KEY.aegisWard,
  'Apocalypse Breath': TCG_ARTWORK_BY_KEY.mythicAstral,
  'Dragonscale Bastion': TCG_ARTWORK_BY_KEY.mythicAstral,
  // 4 Cursed Skill Cards (Dedicated Dark Gothic Aura Art)
  'Crimson Blood Pact': TCG_ARTWORK_BY_KEY.cursedBloodPact,
  'Abyssal Mirror Curse': TCG_ARTWORK_BY_KEY.cursedSoulSiphon,
  'Soul Siphon Hex': TCG_ARTWORK_BY_KEY.cursedSoulSiphon,
  'Void Star Gamble': TCG_ARTWORK_BY_KEY.cursedBloodPact,
  // 2 Giant Story Fable Skill Cards
  "King's Execution": '/src/assets/images/fable_kings_execution_art_1796221788470.jpg',
  'Omniscient Bookmark': '/src/assets/images/fable_omniscient_bookmark_art_1796221789549.jpg',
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
  'Crimson Blood Pact': 'C01/04',
  'Abyssal Mirror Curse': 'C02/04',
  'Soul Siphon Hex': 'C03/04',
  'Void Star Gamble': 'C04/04',
  "King's Execution": 'F01/02',
  'Omniscient Bookmark': 'F02/02',
};

export interface TcgSkillMetadata {
  artworkUrl: string;
  stageTag: 'ATK' | 'DEF' | 'SPL' | 'HEX';
  typeLabel: string;
  collectorNumber: string;
  raritySymbol: '●' | '◆' | '★' | '✦';
  rarityLabel: string;
  moveLabel: string;
  impactStat: string;
  energyOrbCount: number;
  isMonsterExclusive: boolean;
  isCursed: boolean;
}

export function resolveSkillArtwork(
  skill: Pick<SkillCardData, 'name' | 'type' | 'rarity' | 'isCursed' | 'imageUrl'>
): string {
  if (skill.imageUrl && skill.imageUrl.trim()) {
    return skill.imageUrl.trim();
  }
  const byName = ARTWORK_BY_CARD_NAME[skill.name];
  if (byName) return byName;

  if (skill.isCursed) return TCG_ARTWORK_BY_KEY.cursedBloodPact;
  if (skill.rarity === 'God-Tier' || skill.rarity === 'Mythic') {
    return TCG_ARTWORK_BY_KEY.mythicAstral;
  }
  if (skill.rarity === 'Rare') return TCG_ARTWORK_BY_KEY.rareAzure;
  if (skill.type === 'attack') return TCG_ARTWORK_BY_KEY.crimsonCleave;
  if (skill.type === 'guard') return TCG_ARTWORK_BY_KEY.aegisWard;
  return TCG_ARTWORK_BY_KEY.tidalSurge;
}

export function getRaritySymbol(rarity?: string): '●' | '◆' | '★' | '✦' {
  if (rarity === 'God-Tier' || rarity === 'Mythic') return '✦';
  if (rarity === 'Epic') return '★';
  if (rarity === 'Rare') return '◆';
  return '●';
}

export function getStageTag(type: SkillType, isCursed?: boolean): 'ATK' | 'DEF' | 'SPL' | 'HEX' {
  if (isCursed) return 'HEX';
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

export function getMoveLabel(
  type: SkillType,
  isCursed?: boolean,
  forgeType?: SkillCardData['forgeType']
): string {
  if (isCursed) return 'Curse';
  if (forgeType === 'SUMMON') return 'Summon';
  if (forgeType === 'TRAP') return 'Trap';
  if (forgeType === 'INSTANT') return 'Instant';
  if (forgeType === 'STRIKE') return 'Strike';
  if (type === 'attack') return 'Strike';
  if (type === 'guard') return 'Guard';
  return 'Surge';
}

export function getTcgSkillMetadata(skill: SkillCardData): TcgSkillMetadata {
  const rawCost = typeof skill.cost === 'number' ? skill.cost : 1;
  const energyOrbCount = Math.max(1, Math.min(3, Math.round(rawCost)));
  const rarityLabel = skill.rarity ?? 'Common';
  const isCursed = Boolean(skill.isCursed);
  const forgeLabel = skill.forgeType
    ? skill.forgeType === 'SUMMON' && (skill.summonDamage || skill.summonHp)
      ? `SUMMON ${skill.summonDamage ?? 0}/${skill.summonHp ?? 0}`
      : skill.forgeType
    : null;
  const customCategory =
    skill.category &&
    !['attack', 'guard', 'utility', 'cursed', 'monster', 'strike', 'trap', 'instant', 'summon'].includes(
      skill.category.toLowerCase()
    )
      ? skill.category.toUpperCase().slice(0, 12)
      : null;

  return {
    artworkUrl: resolveSkillArtwork(skill),
    stageTag: getStageTag(skill.type, isCursed),
    typeLabel: forgeLabel
      ? forgeLabel
      : customCategory
        ? customCategory
        : isCursed
          ? 'CURSED · 1X'
          : skill.isMonsterExclusive
            ? 'MONSTER EX'
            : getTypeLabel(skill.type),
    collectorNumber: COLLECTOR_NUMBER_BY_NAME[skill.name] ?? (skill.isAdminForged ? 'FG/01' : 'EX/15'),
    raritySymbol: getRaritySymbol(rarityLabel),
    rarityLabel,
    moveLabel: getMoveLabel(skill.type, isCursed, skill.forgeType),
    impactStat: extractImpactStat(skill),
    energyOrbCount,
    isMonsterExclusive: Boolean(skill.isMonsterExclusive),
    isCursed,
  };
}
