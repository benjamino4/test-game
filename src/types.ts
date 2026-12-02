export type PrimaryType = 'STR' | 'AGI' | 'WIS' | 'VIT' | 'CHA' | 'LUK';

export type MonsterTier = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export type BattleMode = 'pvp' | 'pvm';

export type ArenaOmenMotif =
  | 'none'
  | 'blood-moon'
  | 'void-tear'
  | 'starfall'
  | 'glacial-rift'
  | 'astral-eye'
  | 'mire-roots'
  | 'kraken-tentacles'
  | 'chimera-claws'
  | 'lich-crown'
  | 'wyrm-wings';

export interface ArenaBackdropConfig {
  id: string;
  kind: 'default' | 'scenario' | 'bad_omen';
  name: string;
  subtitle: string;
  scenarioCode?: string;
  imageUrl: string;
  filterCss: string;
  tintGradient: string;
  vignetteGradient: string;
  accentColor: string;
  omenMotif: ArenaOmenMotif;
  foreshadowHint?: string;
}

export interface PlayerStats {
  str: number;
  agi: number;
  wis: number;
  vit: number;
  cha: number;
  luk: number;
}

export type CharacterCardVariant =
  | 'obsidian'
  | 'crimson'
  | 'azure'
  | 'violet'
  | 'emerald'
  | 'solar'
  | 'rose'
  | 'prismatic';

export interface Character {
  id: string;
  name: string;
  level: number;
  primaryType: PrimaryType;
  stats: PlayerStats;
  currentVit: number;
  maxVit: number;
  imageUrl?: string;
  title?: string;
  lore?: string;
  variant?: CharacterCardVariant;
  price?: number;
  isCustom?: boolean;
  imageScale?: number;
  isMonster?: boolean;
  monsterTier?: MonsterTier;
  hideStats?: boolean;
}

export type SkillType = 'attack' | 'guard' | 'utility';

export interface SkillCardData {
  id: string;
  name: string;
  cost?: number;
  effect: string;
  type: SkillType;
  rarity?: 'Common' | 'Rare' | 'Epic' | 'Mythic';
  lore?: string;
  mathBreakdown?: string;
  bonusDamage?: number;
  bonusBlock?: number;
  isMonsterExclusive?: boolean;
  monsterSource?: string;
}

export interface MonsterDefinition {
  id: string;
  tier: MonsterTier;
  difficultyLabel: string;
  hideStats: boolean;
  encounterWeight: number;
  badOmenArenaId: string;
  rewardCoins: number;
  rewardXp: number;
  dropRate: number;
  character: Character;
  exclusiveSkills: Omit<SkillCardData, 'id'>[];
}

export interface ArenaFighterState {
  character: Character;
  deckCount: number;
  graveyardCount: number;
  handCount: number;
}

export type TurnPhase =
  | 'DRAW_PHASE'
  | 'PLAYER_TURN'
  | 'OPPONENT_THINKING'
  | 'RESOLVING'
  | 'RESET';
export type CombatAction = 'ATTACK' | 'GUARD';

export interface PlayerProfile {
  id: string;
  telegram_id: string;
  username: string;
  level: number;
  coins: number;
  xp: number;
  wins: number;
  losses: number;
}

export interface MarketListing {
  id: string;
  price: number;
  status: string;
  sellerId: string;
  seller: string;
  card: SkillCardData;
}

export interface BattleResultResponse {
  player: PlayerProfile;
  grossCoins: number;
  taxDeducted: number;
  netCoins: number;
  xpAwarded: number;
  leveledUp: boolean;
}

export interface BuyListingResponse {
  purchase: {
    listingId: string;
    cardId: string;
    price: number;
    taxDeducted: number;
    sellerPayout: number;
    buyerCoinsRemaining: number;
  };
  player: PlayerProfile;
  card: SkillCardData | null;
}
