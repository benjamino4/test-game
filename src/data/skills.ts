import { SkillCardData } from '../types';

export const CURSED_SKILL_CARDS: Omit<SkillCardData, 'id'>[] = [
  {
    name: 'Crimson Blood Pact',
    cost: 3,
    effect: '+22 DMG · Ignores 100% Guard',
    type: 'attack',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'blood_pact',
    cursePenaltyText: 'Penalty: Lose 16% Max HP in self-recoil upon activation (1 use/battle).',
    bonusDamage: 22,
    lore: 'An outlawed covenant written in crimson ink. It shatters any iron wall—at the cost of your own lifeblood.',
    mathBreakdown:
      'Cursed Strike: +22 DMG (WIS-scaled) & bypasses 100% Guard Armor. Penalty: -16% Max HP recoil.',
  },
  {
    name: 'Abyssal Mirror Curse',
    cost: 2,
    effect: 'Block +22 DMG · Reflect 65%',
    type: 'guard',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'abyssal_reflect',
    cursePenaltyText: 'Penalty: Suffers 8 HP abyssal bleed when the mirror shatters (1 use/battle).',
    bonusBlock: 22,
    lore: 'A cracked obsidian mirror stolen from an outer constellation that returns blocked malice manifold.',
    mathBreakdown:
      'Cursed Guard: +22 Block & reflects 65% of blocked incoming DMG back at attacker. Penalty: -8 HP bleed.',
  },
  {
    name: 'Soul Siphon Hex',
    cost: 2,
    effect: '+18 DMG · Heal 55% Dealt',
    type: 'utility',
    rarity: 'Epic',
    isCursed: true,
    curseEffectId: 'soul_siphon',
    cursePenaltyText: 'Penalty: Drains 11% Max HP upfront to ignite the hex (1 use/battle).',
    bonusDamage: 18,
    lore: 'Tears vitality out of both contenders at once, rewarding only those who land the strike unblocked.',
    mathBreakdown:
      'Cursed Siphon: +18 DMG & heals 55% of damage dealt. Penalty: -11% Max HP activation cost.',
  },
  {
    name: 'Void Star Gamble',
    cost: 3,
    effect: '+16 DMG · 100% Crit x2.15',
    type: 'attack',
    rarity: 'Mythic',
    isCursed: true,
    curseEffectId: 'void_gamble',
    cursePenaltyText: 'Penalty: Take +45% incoming DMG this turn & 7 HP burn (1 use/battle).',
    bonusDamage: 16,
    lore: 'Forces Star Stream probability into a guaranteed fatal strike while stripping away your own defense.',
    mathBreakdown:
      'Cursed Surge: +16 DMG & guaranteed 2.15x Critical Strike. Penalty: +45% DMG taken this turn & -7 HP burn.',
  },
];

export const STARTER_INVENTORY: SkillCardData[] = [
  {
    id: 'skill-atk-1',
    name: 'Breaker Cleave',
    cost: 2,
    effect: '+5 DMG next hit',
    type: 'attack',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'An abyssal overhead arc forged in the first scenario. It shears straight through trembling iron stances.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +5 Skill DMG.',
  },
  {
    id: 'skill-utl-2',
    name: 'Tidal Surge',
    cost: 1,
    effect: '+4 Power boost',
    type: 'utility',
    rarity: 'Common',
    bonusDamage: 4,
    lore: 'Channeled currents from the deep channel accelerate every swing with relentless hydrostatic pressure.',
    mathBreakdown: 'Power Buff = +4 Attack DMG amplified by WIS potency.',
  },
  {
    id: 'skill-grd-3',
    name: 'Iron Bulwark',
    cost: 1,
    effect: 'Block +6 DMG',
    type: 'guard',
    rarity: 'Common',
    bonusBlock: 6,
    lore: 'Condensed dark-steel aura anchors the contender’s footing against lethal ambush strikes.',
    mathBreakdown: 'Guard Mitigation combines VIT Armor + CHA Ward + WIS-boosted +6 Block.',
  },
  {
    id: 'collection-res-0',
    name: 'Crimson Slash',
    cost: 2,
    effect: '+5 DMG next hit',
    type: 'attack',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'A high-velocity crimson crescent favored by vanguard duelists inside the Star Stream.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +5 Skill DMG.',
  },
  {
    id: 'collection-res-1',
    name: 'Abyssal Ward',
    cost: 1,
    effect: 'Block +6 DMG',
    type: 'guard',
    rarity: 'Rare',
    bonusBlock: 6,
    lore: 'A glyph-etched barrier woven from constellation ether that absorbs shockwaves upon impact.',
    mathBreakdown: 'Guard Mitigation combines VIT Armor + CHA Ward + WIS-boosted +6 Block.',
  },
  {
    id: 'collection-res-2',
    name: 'Soul Overdrive',
    cost: 1,
    effect: '+4 Power boost',
    type: 'utility',
    rarity: 'Epic',
    bonusDamage: 4,
    lore: 'Temporarily uncaps neural limiters, surging raw narrative probability into your weapon arm.',
    mathBreakdown: 'Power Buff = +4 Attack DMG amplified by WIS potency.',
  },
  {
    id: 'collection-res-3',
    name: 'Riptide Edge',
    cost: 2,
    effect: '+5 DMG next hit',
    type: 'attack',
    rarity: 'Common',
    bonusDamage: 5,
    lore: 'A serrated twin-arc thrust engineered to punish reckless offense during open clashes.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +5 Skill DMG.',
  },
  {
    ...CURSED_SKILL_CARDS[0],
    id: 'cursed-starter-1',
  },
];

export const DOKKAEBI_PACK_POOL: Omit<SkillCardData, 'id'>[] = [
  {
    name: 'Black Flame Burst',
    cost: 3,
    effect: '+8 DMG next hit',
    type: 'attack',
    rarity: 'Mythic',
    bonusDamage: 8,
    lore: 'Abyssal Black Flame Dragon stigma condensed into a single catastrophic blade eruption.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +8 Skill DMG.',
  },
  {
    name: 'Fourth Wall Aegis',
    cost: 2,
    effect: 'Block +9 DMG',
    type: 'guard',
    rarity: 'Mythic',
    bonusBlock: 9,
    lore: 'An impenetrable narrative membrane that turns lethal blows into distant ink scratches.',
    mathBreakdown: 'Guard Mitigation combines VIT Armor + CHA Ward + WIS-boosted +9 Block.',
  },
  {
    name: 'Electrification',
    cost: 2,
    effect: '+6 Power boost',
    type: 'utility',
    rarity: 'Epic',
    bonusDamage: 6,
    lore: 'Pure azure lightning courses through every meridian, turning a single lunge into thunder.',
    mathBreakdown: 'Power Buff = +6 Attack DMG amplified by WIS potency.',
  },
  {
    name: 'Way of the Wind',
    cost: 1,
    effect: '+5 DMG next hit',
    type: 'attack',
    rarity: 'Rare',
    bonusDamage: 5,
    lore: 'Compression of swirling gales around the blade tip for razor-thin vacuum slashes.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +5 Skill DMG.',
  },
  {
    name: 'Aegis of Judgment',
    cost: 1,
    effect: 'Block +7 DMG',
    type: 'guard',
    rarity: 'Epic',
    bonusBlock: 7,
    lore: 'A radiant scales sigil that weighs hostile intent and dulls incoming blades.',
    mathBreakdown: 'Guard Mitigation combines VIT Armor + CHA Ward + WIS-boosted +7 Block.',
  },
  {
    name: 'Starlight Resonance',
    cost: 1,
    effect: '+4 Power boost',
    type: 'utility',
    rarity: 'Rare',
    bonusDamage: 4,
    lore: 'Distant constellations answer your call, lending probability weight to your next strike.',
    mathBreakdown: 'Power Buff = +4 Attack DMG amplified by WIS potency.',
  },
  {
    name: 'Phantom Fang',
    cost: 2,
    effect: '+7 DMG next hit',
    type: 'attack',
    rarity: 'Epic',
    bonusDamage: 7,
    lore: 'Spectral teeth snap shut along the trajectory of your blade after the primary feint.',
    mathBreakdown: 'Strike DMG scales with STR + AGI + WIS-boosted +7 Skill DMG.',
  },
  {
    name: 'Obsidian Bastion',
    cost: 1,
    effect: 'Block +6 DMG',
    type: 'guard',
    rarity: 'Common',
    bonusBlock: 6,
    lore: 'Forged volcanic stone plates rise between contenders for a single decisive beat.',
    mathBreakdown: 'Guard Mitigation combines VIT Armor + CHA Ward + WIS-boosted +6 Block.',
  },
];

let packPullCounter = 0;

export function pullPackCards(
  count = 3,
  extraCustomTemplates: Omit<SkillCardData, 'id'>[] = []
): SkillCardData[] {
  const nonCursedExtras = extraCustomTemplates.filter((c) => !c.isCursed);
  const cursedExtras = extraCustomTemplates.filter((c) => Boolean(c.isCursed));
  const normalPool = [...DOKKAEBI_PACK_POOL, ...nonCursedExtras];
  const cursedPool = [...CURSED_SKILL_CARDS, ...cursedExtras];

  const pulled: SkillCardData[] = [];
  for (let i = 0; i < count; i += 1) {
    packPullCounter += 1;
    // 14% chance for a rare Cursed Relic pull from Dokkaebi Bag!
    const rollCursed = Math.random() < 0.14;
    const pool = rollCursed ? cursedPool : normalPool;
    const template = pool[Math.floor(Math.random() * pool.length)];
    pulled.push({
      ...template,
      id: `pack-card-${Date.now()}-${packPullCounter}`,
    });
  }
  return pulled;
}
