export type PrimaryType = 'STR' | 'AGI' | 'WIS' | 'VIT' | 'CHA' | 'LUK';

export interface PlayerStats {
  str: number;
  agi: number;
  wis: number;
  vit: number;
  cha: number;
  luk: number;
}

export interface Character {
  id: string;
  name: string;
  level: number;
  primaryType: PrimaryType;
  stats: PlayerStats;
  currentVit: number;
  maxVit: number;
  imageUrl?: string;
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
