export type PrimaryType = 'STR' | 'AGI' | 'WIS' | 'VIT' | 'CHA' | 'LUK';

export type MonsterTier =
  | 'Common'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Normal'
  | 'Elite'
  | 'Boss';

export type MonsterAiBehavior = 'Aggressive' | 'Defensive' | 'Tactical';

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
  damageMultiplier?: number;
  xpBonusMultiplier?: number;
  createdByAdmin?: boolean;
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

export type SkillRarity = 'Common' | 'Rare' | 'Epic' | 'Mythic' | 'God-Tier';

export type ForgeCardType = 'STRIKE' | 'TRAP' | 'INSTANT' | 'SUMMON';

export type SkillCardLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type SkillCardUpgradeTier = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type CardLevelRequirements = Partial<Record<SkillCardUpgradeTier, string>>;

export interface CardLevelUpConfig {
  level2Requirement: string;
  level3Requirement: string;
  level2Boost: string;
  level3Boost: string;
  levelRequirements?: CardLevelRequirements;
}

export type CursedEffectId =
  | 'blood_pact'
  | 'abyssal_reflect'
  | 'soul_siphon'
  | 'void_gamble';

export interface SkillCardProgress {
  level: number;
  xp: number;
  usageCount: number;
  winsWithCard?: number;
}

export interface SkillCardData {
  id: string;
  baseCardId?: string;
  name: string;
  cost?: number;
  effect: string;
  type: SkillType;
  forgeType?: ForgeCardType;
  rarity?: SkillRarity;
  category?: string;
  imageUrl?: string;
  artScale?: number;
  artPositionX?: number;
  artPositionY?: number;
  scriptLogic?: string;
  cooldown?: number;
  buffDescription?: string;
  lore?: string;
  mathBreakdown?: string;
  bonusDamage?: number;
  bonusBlock?: number;
  healAmount?: number;
  drawCardsCount?: number;
  bypassGuard?: boolean;
  summonHp?: number;
  summonDamage?: number;
  levelUpConfig?: CardLevelUpConfig;
  isAdminForged?: boolean;
  forgedPrice?: number;
  isMonsterExclusive?: boolean;
  monsterSource?: string;
  isCursed?: boolean;
  cursePenaltyText?: string;
  curseEffectId?: CursedEffectId;
  level?: SkillCardLevel;
  xp?: number;
  usageCount?: number;
  winsWithCard?: number;
}

export interface AdminSkillCategory {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  description?: string;
}

export interface AdminCustomSkillTemplate extends Omit<SkillCardData, 'id'> {
  id: string;
  autoGrantToPlayers?: boolean;
  createdAt?: string;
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
  aiBehavior?: MonsterAiBehavior;
  createdByAdmin?: boolean;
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

export type CombatAction = 'ATTACK' | 'GUARD' | 'FLEE';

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

export interface CharacterProgress {
  level: number;
  xp: number;
  unspentStatPoints: number;
  statUpgrades: PlayerStats;
}

export interface MarketListing {
  id: string;
  price: number;
  status: string;
  sellerId: string;
  seller: string;
  card: SkillCardData;
  isPlayerListing?: boolean;
  offers?: NegotiationOffer[];
}

export interface NegotiationOffer {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  offerPrice: number;
  askingPrice: number;
  feeAmount: number;
  sellerPayout: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface GiftRecord {
  id: string;
  cardName: string;
  recipientName: string;
  sentAt: string;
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

export interface GameEngineConfig {
  baseHp: number;
  hpPerVit: number;
  strAttackFactor: number;
  agiSwiftAttackFactor: number;
  agiDodgePerPoint: number;
  wisSkillPotencyPerPoint: number;
  vitGuardArmorFactor: number;
  chaGuardFactor: number;
  chaCounterFactor: number;
  lukCritPerPoint: number;
  lukCritMultiplier: number;
  fleeBaseChance: number;
  fleeAgiFactor: number;
  fleeLukFactor: number;
  fleeChaFactor: number;
  xpPerLevel: number;
  statPointsPerLevel: number;
  skillXpPerUse: number;
  skillXpPerBattle: number;
  skillXpPerLevel: number;
  marketFeeRate: number;
  coinRewardMultiplier: number;
  xpRewardMultiplier: number;
  customStatPool: number;
}

export interface GameUiConfig {
  appTitle: string;
  primaryAccent: string;
  themePreset: 'abyss' | 'crimson' | 'cyber' | 'solar';
  cardGlowIntensity: number;
  activeEventBanner: string;
  findMatchLabel: string;
  pvmHuntLabel: string;
  globalArenaOverrideId: string | null;
}

export type SystemEventEffectType = 'double_pvm_coins' | 'vit_boost_20' | 'custom_buff';

export interface GlobalSystemEvent {
  id: string;
  title: string;
  description: string;
  effectType: SystemEventEffectType;
  durationHours: number;
  pvmCoinMultiplier?: number;
  vitPercentBonus?: number;
  createdAt: string;
  expiresAt: string;
}

export type HideStatsMode = 'None' | 'All' | 'Enemy Only' | 'Player Only';

export interface SystemOverrideConfig {
  playerHitRate: number;
  critChancePct: number | null;
  critMultiplier: number;
  dodgeChancePct: number | null;
  riggedRngEnabled: boolean;
  forcedNextCardName: string | null;
  forcedNextCrit: boolean;
  hideStatsMode: HideStatsMode;
  hideCardText: boolean;
  fakeEnemyHp: number | null;
  fakeEnemyMaxHp: number | null;
  fakeEnemyStr: number | null;
  coinMultiplier: number;
  xpMultiplier: number;
  taxRatePct: number;
  monsterAggressionLevel: number;
  monsterSkillUsageRate: number;
  updatedAt?: string;
}

export interface PlayerTelemetryTurn {
  turnNumber: number;
  action: CombatAction;
  playedCard: boolean;
  cardName?: string;
  reactionTime: number;
  playerHpPct: number;
  opponentHpPct: number;
  timestamp: string;
}

export interface PlayerPredictionResult {
  predictedMove: 'ATTACK' | 'GUARD';
  confidence: number;
  statement: string;
  aggressionScore: number;
  cowardiceScore: number;
  bluffRate: number;
  panicReaction: number;
  predictabilityScore: number;
  avgReactionTimeMs: number;
  isHesitating: boolean;
  hudWhisper: string;
}

export interface PlayerBehaviorProfile {
  playerId: string;
  playerName: string;
  level: number;
  status: 'In Arena' | 'Online' | 'Observing';
  history: PlayerTelemetryTurn[];
  lastUpdatedAt: string;
}

export interface StudyConfig {
  applyAiPredictionsToEnemy: boolean;
}

export interface GameConfigPayload {
  version: number;
  ui: GameUiConfig;
  engine: GameEngineConfig;
  customScenarios: ArenaBackdropConfig[];
  customCategories: AdminSkillCategory[];
  customSkillCards: AdminCustomSkillTemplate[];
  customMonsters?: MonsterDefinition[];
  systemEvents?: GlobalSystemEvent[];
  systemOverride?: SystemOverrideConfig;
  studySettings?: StudyConfig;
  playerTelemetry?: Record<
    string,
    { playerId: string; playerName: string; recentActions: PlayerTelemetryTurn[] }
  >;
  pendingForcedScenarioId: string | null;
  forcedMonsterId: string | null;
  recentBroadcasts: { id: string; message: string; sentAt: string }[];
}

export type AlignmentTitle =
  | 'Scenario Survivor'
  | 'Bloodstained'
  | 'The Butcher'
  | 'Mercy-Bound'
  | 'The Merciful';

export type JudgmentChoice = 'kill' | 'spare';

export interface JudgmentRecord {
  id: string;
  opponentId: string;
  opponentName: string;
  opponentLevel: number;
  choice: JudgmentChoice;
  coinsAwarded: number;
  nftDestroyed: boolean;
  decidedAt: string;
}

export interface AlignmentState {
  kills: number;
  mercies: number;
  title: AlignmentTitle;
  shatteredNftIds: string[];
  recentJudgments: JudgmentRecord[];
}

export interface WeeklyBiography {
  weekKey: string;
  seasonLabel: string;
  headline: string;
  text: string;
  generatedAt: string;
}

export type DailyScenarioKind =
  | 'pvp_wins'
  | 'pvm_slays'
  | 'judgments'
  | 'skill_uses'
  | 'pack_opens';

export interface DailyScenarioTask {
  id: string;
  code: string;
  title: string;
  description: string;
  kind: DailyScenarioKind;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DailyScenarioState {
  dateKey: string;
  tasks: DailyScenarioTask[];
  completedTotal: number;
}

export type StoryFragmentId =
  | 'frag-guarded'
  | 'frag-merciless'
  | 'frag-stigma-weaver'
  | 'frag-vanguard';

export interface StoryFragmentDefinition {
  id: StoryFragmentId;
  name: string;
  triggerHint: string;
  giantStoryId: string;
  accentColor: string;
}

export interface GiantStoryDefinition {
  id: string;
  title: string;
  grade: 'Historical' | 'Mythical';
  requiredFragmentId: StoryFragmentId;
  requiredCount: number;
  lore: string;
  rewardType: 'stat_buff' | 'skill_card';
  statBuff?: Partial<PlayerStats>;
  rewardSummary: string;
  rewardSkillCard?: Omit<SkillCardData, 'id'>;
}

export interface MatchStoryTelemetry {
  didWin: boolean;
  guardsUsed: number;
  blocksLanded: number;
  critsLanded: number;
  skillsUsed: number;
  attacksUsed: number;
  cursedCardsPlayed: number;
  scenarioTriggered: boolean;
}

export interface GrantedFragmentRecord {
  id: string;
  fragmentId: StoryFragmentId;
  fragmentName: string;
  reason: string;
  newCount: number;
  requiredCount: number;
  giantStoryId: string;
  giantStoryTitle: string;
  grantedAt: string;
}

export interface StoryState {
  fragmentCounts: Record<StoryFragmentId, number>;
  unlockedGiantStoryIds: string[];
  recentGrants: GrantedFragmentRecord[];
}

