import {
  GiantStoryDefinition,
  SkillCardData,
  StoryFragmentDefinition,
  StoryFragmentId,
} from '../types';

export const FABLE_ARTWORK = {
  kingsExecution: '/src/assets/images/fable_kings_execution_art_1796221788470.jpg',
  omniscientBookmark: '/src/assets/images/fable_omniscient_bookmark_art_1796221789549.jpg',
} as const;

export const GIANT_STORY_SKILL_CARDS: Record<
  'kingsExecution' | 'omniscientBookmark',
  Omit<SkillCardData, 'id'>
> = {
  kingsExecution: {
    name: "King's Execution",
    cost: 2,
    effect: '+14 DMG next hit',
    type: 'attack',
    rarity: 'Mythic',
    category: 'Fable',
    bonusDamage: 14,
    imageUrl: FABLE_ARTWORK.kingsExecution,
    lore: 'A Giant Story materialized into steel. Five merciless criticals converge into one sovereign slash.',
    buffDescription:
      'Giant Story Fable Skill: +14 DMG amplified by WIS potency. Rewarded by Gospel of the Merciless Sovereign.',
    mathBreakdown:
      'Fable Strike: Base ATK + WIS-amplified +14 DMG. Can Crit for catastrophic burst.',
  },
  omniscientBookmark: {
    name: 'Omniscient Bookmark',
    cost: 1,
    effect: '+11 Power boost',
    type: 'utility',
    rarity: 'Mythic',
    category: 'Fable',
    bonusDamage: 11,
    imageUrl: FABLE_ARTWORK.omniscientBookmark,
    lore: 'Pages from a thousand read scenarios flutter open, granting sudden mastery over fate.',
    buffDescription:
      'Giant Story Fable Skill: +11 Power boost amplified by WIS potency. Rewarded by Myth of the Fourth Wall.',
    mathBreakdown:
      'Fable Resonance: +11 flat Attack Power added directly to Strike calculations.',
  },
};

export const STORY_FRAGMENTS: Record<StoryFragmentId, StoryFragmentDefinition> = {
  'frag-guarded': {
    id: 'frag-guarded',
    name: 'The One Who Guarded',
    triggerHint: 'Guard 5 times in a winning duel',
    giantStoryId: 'giant-unbreakable-wall',
    accentColor: '#38bdf8',
  },
  'frag-merciless': {
    id: 'frag-merciless',
    name: 'The Merciless',
    triggerHint: 'Land a Critical Hit in a winning duel',
    giantStoryId: 'giant-merciless-king',
    accentColor: '#f43f5e',
  },
  'frag-stigma-weaver': {
    id: 'frag-stigma-weaver',
    name: 'Bearer of Twisted Probability',
    triggerHint: 'Play 3+ Skill Cards or clear a Hidden Scenario',
    giantStoryId: 'giant-fourth-wall',
    accentColor: '#a855f7',
  },
  'frag-vanguard': {
    id: 'frag-vanguard',
    name: 'First Scenario Vanguard',
    triggerHint: 'Win any Arena clash through direct vanguard combat',
    giantStoryId: 'giant-star-vanguard',
    accentColor: '#f59e0b',
  },
};

export const GIANT_STORIES: GiantStoryDefinition[] = [
  {
    id: 'giant-unbreakable-wall',
    title: 'Chronicle of the Unbreakable Wall',
    grade: 'Historical',
    requiredFragmentId: 'frag-guarded',
    requiredCount: 5,
    lore: 'The Constellations whisper of the Contender who stood firm through five relentless salvos without yielding a single step.',
    rewardType: 'stat_buff',
    statBuff: { vit: 4, cha: 3 },
    rewardSummary: 'Permanent +4 VIT (Max HP) & +3 CHA (Guard Ward)',
  },
  {
    id: 'giant-merciless-king',
    title: 'Gospel of the Merciless Sovereign',
    grade: 'Mythical',
    requiredFragmentId: 'frag-merciless',
    requiredCount: 5,
    lore: 'Five fatal criticals carved an unmistakable truth across the Star Stream: hesitation is death.',
    rewardType: 'skill_card',
    rewardSummary: 'Unlocks Mythic Fable Card: King’s Execution (+14 DMG)',
    rewardSkillCard: GIANT_STORY_SKILL_CARDS.kingsExecution,
  },
  {
    id: 'giant-fourth-wall',
    title: 'Myth of the Fourth Wall',
    grade: 'Mythical',
    requiredFragmentId: 'frag-stigma-weaver',
    requiredCount: 5,
    lore: 'By weaving stigmas and twisting scenario probability, the reader became the author of the outcome.',
    rewardType: 'skill_card',
    rewardSummary: 'Unlocks Mythic Fable Card: Omniscient Bookmark (+11 Power)',
    rewardSkillCard: GIANT_STORY_SKILL_CARDS.omniscientBookmark,
  },
  {
    id: 'giant-star-vanguard',
    title: 'Torch of the First Scenario',
    grade: 'Historical',
    requiredFragmentId: 'frag-vanguard',
    requiredCount: 5,
    lore: 'Early victories kindle a stubborn ember that illuminates even the darkest sub-scenarios.',
    rewardType: 'stat_buff',
    statBuff: { str: 3, agi: 3, luk: 2 },
    rewardSummary: 'Permanent +3 STR, +3 AGI & +2 LUK',
  },
];
