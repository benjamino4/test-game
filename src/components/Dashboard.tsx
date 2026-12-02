import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCircle2,
  Coins,
  Eye,
  Gift,
  Home,
  Layers,
  Lock,
  Plus,
  Scale,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Tag,
  UserPlus,
  X,
} from 'lucide-react';
import { CharacterCard } from './CharacterCard';
import { CharacterStoreSection } from './CharacterStoreSection';
import { ExchangeSection } from './ExchangeSection';
import { OrvSystemWindow } from './OrvSystemWindow';
import { PackOpening } from './PackOpening';
import { PlayerProfile } from './PlayerProfile';
import { SkillCard } from './SkillCard';
import { XP_PER_LEVEL } from '../data/characters';
import {
  AdminSkillCategory,
  AlignmentState,
  Character,
  CharacterProgress,
  DailyScenarioState,
  GameEngineConfig,
  GameUiConfig,
  GiftRecord,
  MarketListing,
  PlayerStats,
  PrimaryType,
  SkillCardData,
  WeeklyBiography,
} from '../types';
import {
  computeCombatStatsPreview,
  DEFAULT_ENGINE_CONFIG,
  DEFAULT_UI_CONFIG,
} from '../utils/battleEngine';
import { CustomCharacterInput, STAT_KEYS } from '../utils/characterStore';
import { calculateMarketFee } from '../utils/marketEconomy';
import { canToggleDeckCard } from '../utils/skillProgression';

const DECK_BG_URL =
  '/assets/aistudio/A_vibrant_abstract_background_for_a_mobile_card_game_UI_smoo_c0cb7a0c.jpg';

type DashboardTab = 'home' | 'deck' | 'market' | 'exchange' | 'spectate';
type MarketFilter = 'all' | 'packs' | 'characters' | 'custom';
type DeckCategoryFilter = string;

interface DashboardProps {
  character: Character;
  ownedCharacterIds: string[];
  customCharacters: Character[];
  allOwnedCharacters: Character[];
  progressByCharacter: Record<string, CharacterProgress>;
  activeUnspentStatPoints: number;
  username: string;
  coins: number;
  xp: number;
  wins: number;
  losses: number;
  winRate: number;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  marketListings: MarketListing[];
  recentGifts: GiftRecord[];
  isLoadingListings: boolean;
  buyingListingId: string | null;
  marketNotice: string | null;
  isAuthenticating: boolean;
  backendNotice: string | null;
  uiConfig?: GameUiConfig;
  engineConfig?: GameEngineConfig;
  customCategories?: AdminSkillCategory[];
  pvmVictories: number;
  alignment: AlignmentState;
  weeklyBiography: WeeklyBiography;
  dailyScenarios: DailyScenarioState;
  onRefreshBiography: () => void;
  onClaimDailyScenario: (taskId: string) => void;
  onRefreshListings: () => void;
  onBuyListing: (listingId: string) => void;
  onNegotiateListing: (listingId: string, offerPrice: number) => void;
  onAcceptIncomingOffer: (listingId: string, offerId: string) => void;
  onDeclineIncomingOffer: (listingId: string, offerId: string) => void;
  onCancelPlayerListing: (listingId: string) => void;
  onToggleDeckCard: (cardId: string) => void;
  onSellCardToMarket: (
    cardId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  onGiftCardToAlly: (
    cardId: string,
    recipientName: string
  ) => { ok: boolean; message: string };
  onUpgradeCharacterStat: (
    characterId: string,
    statKey: keyof PlayerStats
  ) => void;
  onOpenPack: () => Promise<SkillCardData[]> | SkillCardData[];
  onPurchaseCharacter: (characterId: string) => { ok: boolean; message: string };
  onEquipCharacter: (characterId: string) => void;
  onCreateCustomCharacter: (
    input: CustomCharacterInput
  ) => { ok: boolean; message: string };
  onFindMatch: () => void;
  onHuntMonster: () => void;
}

const SPOTLIGHT_BY_TYPE: Record<PrimaryType, string> = {
  STR: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(239,68,68,0.34) 38%, transparent 72%)',
  AGI: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(56,189,248,0.34) 38%, transparent 72%)',
  WIS: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(168,85,247,0.34) 38%, transparent 72%)',
  VIT: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(16,185,129,0.34) 38%, transparent 72%)',
  CHA: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(245,158,11,0.34) 38%, transparent 72%)',
  LUK: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(236,72,153,0.34) 38%, transparent 72%)',
};

const DOKKAEBI_LEDGER = [
  { id: 'ldg-1', label: 'Sub-Scenario #03 Clear', amount: '+300', isTax: false, time: '12m ago' },
  { id: 'ldg-2', label: 'Dokkaebi Channel Tax (5%)', amount: '-15', isTax: true, time: '12m ago' },
  { id: 'ldg-3', label: 'P2P Skill Sale: Crimson Slash', amount: '+450', isTax: false, time: '1h ago' },
  { id: 'ldg-4', label: 'Dokkaebi Market Levy (5%)', amount: '-23', isTax: true, time: '1h ago' },
  { id: 'ldg-5', label: 'Arena Duel Bounty', amount: '+180', isTax: false, time: '3h ago' },
  { id: 'ldg-6', label: 'Dokkaebi Entry Tribute', amount: '-50', isTax: true, time: '3h ago' },
];

type AllyStatus = 'Online' | 'In Duel' | 'Offline' | 'Invited';

interface Ally {
  id: string;
  name: string;
  initials: string;
  status: AllyStatus;
  accent: string;
}

const INITIAL_ALLIES: Ally[] = [
  {
    id: 'ally-1',
    name: 'Yoo_Joonghyuk',
    initials: 'YJ',
    status: 'Online',
    accent: 'from-cyan-500/40 to-blue-900/60',
  },
  {
    id: 'ally-2',
    name: 'Han_Sooyoung',
    initials: 'HS',
    status: 'Online',
    accent: 'from-purple-500/40 to-fuchsia-900/60',
  },
  {
    id: 'ally-3',
    name: 'Jung_Heewon',
    initials: 'JH',
    status: 'In Duel',
    accent: 'from-red-500/40 to-rose-900/60',
  },
  {
    id: 'ally-4',
    name: 'Lee_Hyunsung',
    initials: 'LH',
    status: 'Offline',
    accent: 'from-zinc-500/40 to-zinc-800/60',
  },
];

interface AscensionProtocolProps {
  level: number;
  winRate: number;
  coins: number;
}

const AscensionProtocol: React.FC<AscensionProtocolProps> = ({
  level,
  winRate,
  coins,
}) => {
  if (level < 50) return null;

  const levelPct = Math.min(100, Math.round((level / 50) * 100));
  const winRatePct = Math.min(100, Math.round((winRate / 60) * 100));
  const coinsPct = Math.min(100, Math.round((coins / 50000) * 100));
  const canAscend = level >= 50 && winRate > 60 && coins >= 50000;

  return (
    <section
      aria-label="Ascension Protocol"
      className="border border-dashed border-white bg-white/5 backdrop-blur-xl rounded-2xl p-4 text-white"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-[11px] font-black tracking-[0.24em] uppercase text-white">
          ASCENSION PROTOCOL
        </h2>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">
          Constellation
        </span>
      </div>

      <div className="space-y-2.5">
        <div>
          <div className="flex items-baseline justify-between text-[11px] mb-1">
            <span className="font-semibold text-white">
              LEVEL 50 (Currently {level})
            </span>
            <span className="font-black italic text-xs text-white tabular-nums">
              {level}/50
            </span>
          </div>
          <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${levelPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between text-[11px] mb-1">
            <span className="font-semibold text-white">
              WIN RATE &gt; 60% (Currently {winRate}%)
            </span>
            <span className="font-black italic text-xs text-white tabular-nums">
              {winRate}%
            </span>
          </div>
          <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${winRatePct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between text-[11px] mb-1">
            <span className="font-semibold text-white">
              50,000 COINS (Currently {coins.toLocaleString()})
            </span>
            <span className="font-black italic text-xs text-white tabular-nums">
              {coins.toLocaleString()}
            </span>
          </div>
          <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${coinsPct}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!canAscend}
        className={`mt-3 w-full min-h-[36px] rounded-full border text-[11px] font-black tracking-[0.2em] uppercase inline-flex items-center justify-center gap-1.5 ${
          canAscend
            ? 'bg-white text-black border-white cursor-pointer'
            : 'bg-white/10 border-white/25 text-white/50 cursor-not-allowed'
        }`}
      >
        <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{canAscend ? 'ASCEND' : 'LOCKED'}</span>
      </button>
    </section>
  );
};

const THEME_SHELL_BG: Record<GameUiConfig['themePreset'], string> = {
  abyss: 'bg-black',
  crimson: 'bg-gradient-to-b from-[#160509] via-black to-[#120408]',
  cyber: 'bg-gradient-to-b from-[#04121b] via-black to-[#07111a]',
  solar: 'bg-gradient-to-b from-[#171104] via-black to-[#120b03]',
};

export const Dashboard: React.FC<DashboardProps> = ({
  character,
  ownedCharacterIds,
  customCharacters,
  allOwnedCharacters,
  progressByCharacter,
  activeUnspentStatPoints,
  username,
  coins,
  xp,
  wins,
  losses,
  winRate,
  inventoryCards,
  activeDeckIds,
  marketListings,
  recentGifts,
  isLoadingListings,
  buyingListingId,
  marketNotice,
  isAuthenticating,
  backendNotice,
  uiConfig = DEFAULT_UI_CONFIG,
  engineConfig = DEFAULT_ENGINE_CONFIG,
  customCategories = [],
  pvmVictories,
  alignment,
  weeklyBiography,
  dailyScenarios,
  onRefreshBiography,
  onClaimDailyScenario,
  onRefreshListings,
  onBuyListing,
  onNegotiateListing,
  onAcceptIncomingOffer,
  onDeclineIncomingOffer,
  onCancelPlayerListing,
  onToggleDeckCard,
  onSellCardToMarket,
  onGiftCardToAlly,
  onUpgradeCharacterStat,
  onOpenPack,
  onPurchaseCharacter,
  onEquipCharacter,
  onCreateCustomCharacter,
  onFindMatch,
  onHuntMonster,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [marketFilter, setMarketFilter] = useState<MarketFilter>('all');
  const [deckCategory, setDeckCategory] = useState<DeckCategoryFilter>('all');
  const [tabBounceKey, setTabBounceKey] = useState<Record<DashboardTab, number>>({
    home: 0,
    deck: 0,
    market: 0,
    exchange: 0,
    spectate: 0,
  });

  // Interactive Modal / Tooltip States
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [showXpTooltip, setShowXpTooltip] = useState(false);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showCardZoom, setShowCardZoom] = useState(false);
  const [showLockedWindow, setShowLockedWindow] = useState(false);

  // Flip-Open Deck Overlay & Skill Card Detail + Sell/Gift Modal
  const [showDeckOverlay, setShowDeckOverlay] = useState(false);
  const [selectedDeckCard, setSelectedDeckCard] = useState<SkillCardData | null>(null);
  const [deckActionNotice, setDeckActionNotice] = useState<string | null>(null);
  const [cardInspectAction, setCardInspectAction] = useState<'none' | 'sell' | 'gift'>('none');
  const [sellAskingPrice, setSellAskingPrice] = useState('150');
  const [giftRecipient, setGiftRecipient] = useState('Yoo_Joonghyuk');

  // Nebula / Allies State
  const [allies, setAllies] = useState<Ally[]>(INITIAL_ALLIES);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [invitePlayerId, setInvitePlayerId] = useState('');

  const xpPerLevel = Math.max(20, Math.round(engineConfig.xpPerLevel || XP_PER_LEVEL));
  const combatPreview = computeCombatStatsPreview(character.stats, engineConfig);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = invitePlayerId.trim();
    if (!trimmed) return;
    const cleanName = trimmed.replace(/^@/, '');
    const initials = cleanName.slice(0, 2).toUpperCase();
    setAllies((prev) => [
      {
        id: `ally-${Date.now()}`,
        name: cleanName,
        initials,
        status: 'Invited',
        accent: 'from-emerald-500/40 to-teal-900/60',
      },
      ...prev,
    ]);
    setInvitePlayerId('');
    setShowInviteModal(false);
  };

  const handleSelectTab = (tab: DashboardTab) => {
    setTabBounceKey((prev) => ({
      ...prev,
      [tab]: prev[tab] + 1,
    }));

    if (tab === 'deck') {
      setShowDeckOverlay(true);
      setActiveTab('deck');
      return;
    }

    setShowDeckOverlay(false);
    setActiveTab(tab);

    if (tab === 'exchange') {
      onRefreshListings();
    }

    if (tab === 'spectate' && character.level < 50) {
      setShowLockedWindow(true);
    }
  };

  const handleSetInDeck = (card: SkillCardData) => {
    const check = canToggleDeckCard({
      card,
      inventoryCards,
      activeDeckIds,
    });
    if (!check.ok) {
      setDeckActionNotice(check.error);
      return;
    }
    onToggleDeckCard(card.id);
    setDeckActionNotice(
      check.nextAction === 'remove'
        ? `${card.name} removed from active Deck.`
        : `${card.name} set in active Deck!`
    );
  };

  const shellBgClass = THEME_SHELL_BG[uiConfig.themePreset] ?? 'bg-black';

  return (
    <div className="font-ios min-h-screen bg-black text-white flex items-center justify-center sm:py-3">
      {/* Mobile Shell with Liquid Glass Controls */}
      <div
        className={`w-full max-w-[404px] min-h-screen sm:min-h-[844px] sm:rounded-[34px] sm:border sm:border-white/15 ${shellBgClass} flex flex-col justify-between px-4 pt-4 pb-4 relative overflow-hidden`}
      >
        {/* TOP LIQUID GLASS PILL HEADER */}
        <header
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 8px 32px rgba(0, 0, 0, 0.5)',
          }}
          className="relative z-30 flex items-center justify-between gap-2 px-3 py-2 bg-white/10 backdrop-blur-2xl border border-white/30 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
        >
          {/* Left: Interactive Profile Avatar & Username */}
          <motion.div
            role="button"
            tabIndex={0}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowXpTooltip(false);
              setShowProfileModal(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setShowXpTooltip(false);
                setShowProfileModal(true);
              }
            }}
            aria-label="Open Contender Profile"
            className="flex items-center gap-2.5 min-w-0 cursor-pointer focus-visible:outline-none"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/50 shrink-0 bg-zinc-900">
              {character.imageUrl ? (
                <img
                  src={character.imageUrl}
                  alt={username}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-black text-xs text-white">
                  {username.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55 leading-none">
                {alignment.title || uiConfig.appTitle || 'THE TIDE'}
              </span>
              <span className="block mt-0.5 text-xs font-bold tracking-tight text-white truncate">
                {username}
              </span>
            </div>
          </motion.div>

          {/* Center: Clickable Level Badge with Hover Bounce + XP Tooltip */}
          <motion.button
            type="button"
            whileHover={{ y: [0, -4, 0] }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setShowXpTooltip((prev) => !prev)}
            aria-expanded={showXpTooltip}
            aria-label="Toggle XP details"
            className="shrink-0 px-3 py-1 rounded-full bg-white/10 border border-white/30 hover:border-white/60 transition-colors cursor-pointer"
          >
            <span className="text-xs font-black italic tracking-tight text-white tabular-nums">
              Lv. {character.level}
            </span>
          </motion.button>

          {/* Right: Clickable Coin Balance with Hover Shine + Dokkaebi Ledger */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowXpTooltip(false);
              setShowLedgerModal(true);
            }}
            aria-label="Open Dokkaebi Ledger"
            className="group relative overflow-hidden shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 border border-white/25 hover:border-amber-300/70 transition-colors cursor-pointer"
          >
            {/* Hover Diagonal Shine Sweep */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-20deg] group-hover:translate-x-[200%] transition-transform duration-700 ease-out"
            />
            <Coins className="relative z-10 w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="relative z-10 text-xs font-black italic tracking-tight text-white tabular-nums">
              {coins.toLocaleString()}
            </span>
          </motion.button>
        </header>

        {/* ADMIN LIVE EVENT BANNER */}
        {uiConfig.activeEventBanner?.trim() && (
          <div
            role="status"
            style={{ borderColor: uiConfig.primaryAccent }}
            className="relative z-20 mt-2 rounded-xl bg-white/10 border px-3 py-1.5 text-[11px] font-bold text-center text-white shadow-lg"
          >
            {uiConfig.activeEventBanner}
          </div>
        )}

        {/* LEVEL XP TOOLTIP POPOVER */}
        <AnimatePresence>
          {showXpTooltip && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="absolute top-[68px] inset-x-4 z-40 rounded-2xl bg-black/90 backdrop-blur-2xl border border-white/30 p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                  <span className="text-[11px] font-black uppercase tracking-[0.18em] text-white">
                    XP &amp; LEVEL PROGRESSION
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowXpTooltip(false)}
                  aria-label="Dismiss XP tooltip"
                  className="text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-white/75 font-medium">Current XP</span>
                <span className="font-black italic text-cyan-300 tabular-nums">
                  {xp.toLocaleString()} / {xpPerLevel} XP
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden mb-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-white transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((xp / xpPerLevel) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Every <span className="font-bold text-white">{xpPerLevel} XP</span> levels up your character and grants{' '}
                <span className="font-bold text-cyan-300">
                  +{engineConfig.statPointsPerLevel} Stat Points
                </span>{' '}
                to upgrade any stat you choose!
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {(isAuthenticating || backendNotice) && (
          <div className="relative z-20 mt-2 rounded-xl bg-white/5 border border-white/15 px-3 py-1.5 text-[11px] text-white/75 flex items-center justify-between gap-2">
            <span className="truncate">
              {isAuthenticating ? 'Syncing Contender profile...' : backendNotice}
            </span>
          </div>
        )}

        {/* MAIN STAGE */}
        <main className="relative z-10 flex-1 flex flex-col justify-between py-3 gap-3">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div
                key="tab-home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="flex-1 flex flex-col justify-between gap-3"
              >
                {/* CENTER STAGE: FULL-COLOR CHARACTER CARD (TAP TO ZOOM) */}
                <section
                  aria-label="Contender Showcase"
                  className="relative flex-1 flex flex-col items-center justify-center py-2"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute w-80 h-96 rounded-full blur-2xl"
                    style={{
                      background: SPOTLIGHT_BY_TYPE[character.primaryType],
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute w-48 h-56 rounded-full blur-xl bg-white/10"
                  />

                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    onClick={() => setShowCardZoom(true)}
                    role="button"
                    tabIndex={0}
                    aria-label="Tap to inspect full character card lore and stats"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowCardZoom(true);
                      }
                    }}
                    className="relative z-10 w-[166px] min-[390px]:w-[184px] cursor-pointer focus-visible:outline-none"
                  >
                    <CharacterCard character={character} stats={character.stats} />
                  </motion.div>
                  <span className="relative z-10 mt-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
                    Tap Card to Inspect
                  </span>
                  {activeUnspentStatPoints > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCardZoom(true)}
                      className="relative z-10 mt-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-300/60 text-[11px] font-black uppercase tracking-wider text-amber-200 inline-flex items-center gap-1.5 shadow-[0_0_18px_rgba(245,158,11,0.35)] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      Upgrade Stats (+{activeUnspentStatPoints} pts)
                    </button>
                  )}
                </section>

                {/* NEBULA / ALLIES HORIZONTAL LIST */}
                <section aria-label="Nebula Allies" className="relative z-20">
                  <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
                    <span className="text-[10px] font-black uppercase tracking-[0.22em] text-white/75">
                      NEBULA / ALLIES
                    </span>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowInviteModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-white" aria-hidden="true" />
                      Invite Ally
                    </motion.button>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {allies.map((ally) => {
                      const dotColor =
                        ally.status === 'Online'
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                          : ally.status === 'In Duel'
                            ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                            : ally.status === 'Invited'
                              ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
                              : 'bg-zinc-500';
                      return (
                        <div
                          key={ally.id}
                          className="shrink-0 flex items-center gap-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-2.5 py-2 min-w-[138px]"
                        >
                          <div className="relative shrink-0">
                            <div
                              className={`w-8 h-8 rounded-full bg-gradient-to-br ${ally.accent} border border-white/40 flex items-center justify-center text-[11px] font-black text-white`}
                            >
                              {ally.initials}
                            </div>
                            <span
                              aria-hidden="true"
                              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-black ${dotColor}`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white truncate max-w-[92px]">
                              {ally.name}
                            </p>
                            <p className="text-[9px] font-semibold uppercase tracking-wider text-white/55">
                              {ally.status}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* HIDDEN UNTIL LEVEL 50: ASCENSION PROTOCOL */}
                <AscensionProtocol
                  level={character.level}
                  winRate={winRate}
                  coins={coins}
                />

                {/* DAILY SCENARIOS COMPACT BAR */}
                {(() => {
                  const claimedCount = dailyScenarios.tasks.filter((t) => t.claimed).length;
                  const readyCount = dailyScenarios.tasks.filter(
                    (t) => !t.claimed && t.progress >= t.target
                  ).length;
                  return (
                    <button
                      type="button"
                      onClick={() => setShowDailyModal(true)}
                      className="w-full rounded-2xl bg-cyan-950/35 hover:bg-cyan-950/50 border border-cyan-400/35 px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CalendarCheck className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
                        <div className="text-left min-w-0">
                          <span className="block font-mono text-[10px] font-black uppercase tracking-[0.16em] text-cyan-200 truncate">
                            DAILY SCENARIOS · {claimedCount}/{dailyScenarios.tasks.length}
                          </span>
                          <span className="block text-[10px] text-white/65 truncate">
                            {readyCount > 0
                              ? `${readyCount} Scenario Reward Ready to Claim!`
                              : dailyScenarios.tasks[0]?.title ?? 'Star Stream Daily Missions'}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          readyCount > 0
                            ? 'bg-amber-400 text-black animate-pulse'
                            : 'bg-white/10 text-cyan-200 border border-cyan-300/30'
                        }`}
                      >
                        {readyCount > 0 ? 'CLAIM' : 'VIEW'}
                      </span>
                    </button>
                  );
                })()}

                {/* 3. BATTLE MODE BUTTONS: PVP DUEL & PVM MONSTER HUNT */}
                <div className="grid grid-cols-2 gap-2.5">
                  <motion.button
                    type="button"
                    style={{
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 0 20px rgba(255, 255, 255, 0.18)',
                    }}
                    whileHover={{
                      scale: 1.02,
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 0 28px rgba(255, 255, 255, 0.35)',
                    }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    onClick={onFindMatch}
                    className="group relative overflow-hidden w-full rounded-full bg-white/20 backdrop-blur-lg border border-white/40 py-3.5 px-3 text-white text-xs font-bold tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-colors hover:bg-white/25 cursor-pointer whitespace-nowrap"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg] group-hover:translate-x-[320%] transition-transform duration-700 ease-out"
                    />
                    <Swords className="relative z-10 w-4 h-4 shrink-0 text-white" aria-hidden="true" />
                    <span className="relative z-10 truncate">
                      {uiConfig.findMatchLabel || 'FIND MATCH'}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    style={{
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 20px rgba(244, 63, 94, 0.28)',
                    }}
                    whileHover={{
                      scale: 1.02,
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 0 28px rgba(244, 63, 94, 0.45)',
                    }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    onClick={onHuntMonster}
                    className="group relative overflow-hidden w-full rounded-full bg-rose-950/65 backdrop-blur-lg border border-rose-400/55 py-3.5 px-3 text-rose-100 text-xs font-bold tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-colors hover:bg-rose-900/70 cursor-pointer whitespace-nowrap"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-rose-200/25 to-transparent skew-x-[-20deg] group-hover:translate-x-[320%] transition-transform duration-700 ease-out"
                    />
                    <Skull className="relative z-10 w-4 h-4 shrink-0 text-rose-300" aria-hidden="true" />
                    <span className="relative z-10 truncate">
                      {uiConfig.pvmHuntLabel || 'PVM HUNT'}
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            )}

            {activeTab === 'market' && (
              <motion.div
                key="tab-market"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="flex-1 flex flex-col gap-3.5 py-1 overflow-y-auto no-scrollbar pb-4"
              >
                {/* Sticky Top Back Bar */}
                <div className="sticky top-0 z-20 -mx-1 px-1 py-1.5 bg-black/85 backdrop-blur-md flex items-center justify-between gap-2 border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => handleSelectTab('home')}
                    aria-label="Back to Home"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-xs font-black tracking-[0.2em] uppercase text-white">
                    DOKKAEBI STORE
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('exchange')}
                    className="px-2.5 py-1 rounded-full bg-cyan-400/15 border border-cyan-300/40 text-[10px] font-bold uppercase tracking-wider text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
                  >
                    Exchange
                  </button>
                </div>

                {/* STORE CATEGORY TABS */}
                <div
                  role="tablist"
                  aria-label="Store categories"
                  className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/[0.06] border border-white/15 shrink-0"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'packs', label: 'Skill Pack' },
                      { id: 'characters', label: 'Characters' },
                      { id: 'custom', label: 'Custom' },
                    ] as const
                  ).map(({ id, label }) => {
                    const isSelected = marketFilter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setMarketFilter(id)}
                        className={`min-h-[32px] px-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-white text-black'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* DOKKAEBI BAGS (SKILL CARD PACK) */}
                {(marketFilter === 'all' || marketFilter === 'packs') && (
                  <PackOpening
                    onRipPack={onOpenPack}
                    onInspectCard={(card) => {
                      setDeckActionNotice(null);
                      setSelectedDeckCard(card);
                    }}
                  />
                )}

                {(marketFilter === 'all' ||
                  marketFilter === 'characters' ||
                  marketFilter === 'custom') && (
                  <CharacterStoreSection
                    coins={coins}
                    ownedIds={ownedCharacterIds}
                    customCharacters={customCharacters}
                    progressByCharacter={progressByCharacter}
                    activeCharacterId={character.id}
                    customStatPool={engineConfig.customStatPool}
                    showCatalog={
                      marketFilter === 'all' || marketFilter === 'characters'
                    }
                    showCustomForge={
                      marketFilter === 'all' || marketFilter === 'custom'
                    }
                    onPurchaseCharacter={onPurchaseCharacter}
                    onEquipCharacter={onEquipCharacter}
                    onCreateCustomCharacter={onCreateCustomCharacter}
                  />
                )}
              </motion.div>
            )}

            {activeTab === 'exchange' && (
              <motion.div
                key="tab-exchange"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="flex-1 flex flex-col min-h-0"
              >
                <ExchangeSection
                  coins={coins}
                  marketFeeRate={engineConfig.marketFeeRate}
                  inventoryCards={inventoryCards}
                  marketListings={marketListings}
                  recentGifts={recentGifts}
                  isLoadingListings={isLoadingListings}
                  buyingListingId={buyingListingId}
                  marketNotice={marketNotice}
                  allyNames={allies.map((a) => a.name)}
                  onBack={() => handleSelectTab('home')}
                  onRefreshListings={onRefreshListings}
                  onBuyListing={onBuyListing}
                  onNegotiateListing={onNegotiateListing}
                  onAcceptIncomingOffer={onAcceptIncomingOffer}
                  onDeclineIncomingOffer={onDeclineIncomingOffer}
                  onCancelPlayerListing={onCancelPlayerListing}
                  onSellCardToMarket={onSellCardToMarket}
                  onGiftCardToAlly={onGiftCardToAlly}
                />
              </motion.div>
            )}

            {activeTab === 'spectate' && (
              <motion.div
                key="tab-spectate"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="flex-1 flex flex-col justify-between py-1 px-1"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => handleSelectTab('home')}
                    aria-label="Back to Home"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-xs font-black tracking-[0.2em] uppercase text-white/75">
                    SPECTATE
                  </span>
                  <span className="w-14" aria-hidden="true" />
                </div>

                <div className="flex-1 flex flex-col justify-center items-center text-center px-1">
                  <div className="w-full rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 p-6 shadow-xl">
                    <div className="w-12 h-12 mx-auto rounded-full bg-white/10 border border-white/30 flex items-center justify-center mb-3">
                      <Eye className="w-6 h-6 text-white" aria-hidden="true" />
                    </div>
                    <h2 className="text-xs font-black tracking-[0.24em] uppercase text-white">
                      CONSTELLATION SANCTUM
                    </h2>
                    <p className="mt-2.5 text-xs text-white/70 leading-relaxed">
                      Feature Locked: Requires Level 50 to observe live Constellation scenarios.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowLockedWindow(true)}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 border border-white/30 text-[10px] font-black tracking-[0.18em] uppercase text-white hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Inspect Lock Status
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* iOS 27 LIQUID GLASS BOTTOM TAB BAR */}
        <div className="relative z-30 flex justify-center pt-1">
          <nav
            aria-label="Primary Navigation"
            style={{
              boxShadow:
                'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 12px 36px rgba(0, 0, 0, 0.85)',
            }}
            className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-full px-2.5 py-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)]"
          >
            <ul className="flex items-center justify-center gap-1">
              {(
                [
                  { id: 'home', label: 'Home', Icon: Home },
                  { id: 'deck', label: 'Deck', Icon: Layers },
                  { id: 'market', label: 'Store', Icon: ShoppingBag },
                  { id: 'exchange', label: 'Exchange', Icon: Scale },
                  { id: 'spectate', label: 'Spectate', Icon: Eye },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <li key={id} className="relative">
                    <button
                      type="button"
                      onClick={() => handleSelectTab(id)}
                      aria-label={label}
                      aria-current={isActive ? 'page' : undefined}
                      className="relative px-3.5 py-2 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none"
                    >
                      {isActive && (
                        <motion.span
                          layoutId="liquid-tab-active-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 30,
                          }}
                          style={{
                            boxShadow:
                              'inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 0 16px rgba(255, 255, 255, 0.35)',
                          }}
                          className="absolute inset-0 rounded-full bg-white/20 backdrop-blur-md border border-white/35"
                        />
                      )}

                      <motion.div
                        key={`${id}-${tabBounceKey[id]}`}
                        initial={false}
                        animate={
                          tabBounceKey[id] > 0
                            ? { y: [0, -5, 0], scale: [1, 1.2, 1] }
                            : { y: 0, scale: 1 }
                        }
                        transition={{
                          duration: 0.3,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="relative z-10 flex items-center justify-center"
                      >
                        <Icon
                          className="w-5 h-5 text-white"
                          strokeWidth={isActive ? 2.4 : 1.85}
                          aria-hidden="true"
                        />
                      </motion.div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* MODAL 1: PLAYER FULL PROFILE & WEEKLY BIOGRAPHY */}
        <AnimatePresence>
          {showProfileModal && (
            <PlayerProfile
              username={username}
              character={character}
              wins={wins}
              losses={losses}
              winRate={winRate}
              xp={xp}
              xpPerLevel={xpPerLevel}
              pvmVictories={pvmVictories}
              activeUnspentStatPoints={activeUnspentStatPoints}
              alignment={alignment}
              weeklyBiography={weeklyBiography}
              onRefreshBiography={onRefreshBiography}
              onOpenStatUpgrade={() => {
                setShowProfileModal(false);
                setShowCardZoom(true);
              }}
              onClose={() => setShowProfileModal(false)}
            />
          )}
        </AnimatePresence>

        {/* MODAL 1B: DAILY SCENARIOS PANEL */}
        <AnimatePresence>
          {showDailyModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/82 backdrop-blur-md flex items-center justify-center px-3.5"
              onClick={() => setShowDailyModal(false)}
              role="dialog"
              aria-modal="true"
              aria-label="Daily Scenarios"
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.92, opacity: 0, y: 10 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[366px] rounded-3xl bg-slate-950/95 border border-cyan-400/45 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.95),0_0_32px_rgba(34,211,238,0.2)]"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
                  <button
                    type="button"
                    onClick={() => setShowDailyModal(false)}
                    aria-label="Back from Daily Scenarios"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <div className="text-right">
                    <h3 className="font-mono text-xs font-black uppercase tracking-[0.18em] text-cyan-200">
                      DAILY SCENARIOS
                    </h3>
                    <p className="font-mono text-[9px] text-white/50">
                      Cycle: {dailyScenarios.dateKey} · Cleared Total: {dailyScenarios.completedTotal}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5">
                  {dailyScenarios.tasks.map((task) => {
                    const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
                    const isReady = !task.claimed && task.progress >= task.target;
                    return (
                      <div
                        key={task.id}
                        className={`rounded-2xl p-3 border ${
                          task.claimed
                            ? 'bg-emerald-950/25 border-emerald-400/35'
                            : isReady
                              ? 'bg-amber-950/25 border-amber-400/55'
                              : 'bg-white/[0.04] border-white/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[9px] font-black uppercase tracking-[0.14em] text-cyan-300">
                              {task.code}
                            </span>
                            <h4 className="text-xs font-black text-white leading-tight">
                              {task.title}
                            </h4>
                            <p className="mt-0.5 text-[11px] text-white/70">
                              {task.description}
                            </p>
                          </div>
                          {task.claimed ? (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Cleared
                            </span>
                          ) : isReady ? (
                            <button
                              type="button"
                              onClick={() => onClaimDailyScenario(task.id)}
                              className="shrink-0 px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[10px] font-black uppercase tracking-wider cursor-pointer"
                            >
                              Claim
                            </button>
                          ) : (
                            <span className="shrink-0 font-mono text-[10px] font-bold text-white/65 tabular-nums">
                              {task.progress}/{task.target}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                task.claimed
                                  ? 'bg-emerald-400'
                                  : isReady
                                    ? 'bg-amber-400'
                                    : 'bg-cyan-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[9px] font-bold text-amber-300 tabular-nums">
                            +{task.rewardCoins}C · +{task.rewardXp}XP
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 2: DOKKAEBI LEDGER (COIN GAINS & TAXES PAID) */}
        <AnimatePresence>
          {showLedgerModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-md flex items-center justify-center px-4"
              onClick={() => setShowLedgerModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] rounded-3xl bg-zinc-950/95 border border-white/25 p-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.95)]"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setShowLedgerModal(false)}
                    aria-label="Back from Dokkaebi Ledger"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <h3 className="text-xs font-black uppercase tracking-[0.16em] text-white">
                      DOKKAEBI LEDGER
                    </h3>
                  </div>
                </div>

                <div className="mb-3 rounded-2xl bg-white/5 border border-white/15 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                    Current Balance
                  </span>
                  <span className="text-base font-black italic text-amber-300 tabular-nums">
                    {coins.toLocaleString()} Coins
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {DOKKAEBI_LEDGER.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {entry.label}
                        </p>
                        <p className="text-[10px] text-white/45">{entry.time}</p>
                      </div>
                      <span
                        className={`text-xs font-black italic tabular-nums shrink-0 ${
                          entry.isTax ? 'text-red-400' : 'text-emerald-300'
                        }`}
                      >
                        {entry.amount}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 3: FULL-SCREEN CHARACTER CARD ZOOM WITH LORE & STATS */}
        <AnimatePresence>
          {showCardZoom && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center px-5 py-6 overflow-y-auto"
              onClick={() => setShowCardZoom(false)}
            >
              <motion.div
                initial={{ scale: 0.84, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.88, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] flex flex-col items-center"
              >
                <div className="sticky top-0 z-20 w-full flex items-center justify-between gap-2 mb-3 py-1 bg-black/80 backdrop-blur-md rounded-full px-2 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setShowCardZoom(false)}
                    aria-label="Back from card inspect"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/25 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/75 pr-2">
                    CONTENDER ARCHIVE
                  </span>
                </div>

                {/* Enlarged Interactive 3D Tilt Character Card */}
                <div className="w-[240px]">
                  <CharacterCard character={character} stats={character.stats} />
                </div>

                {/* Full Lore, Owned Switcher & All 6 Stats Panel */}
                <div className="mt-4 w-full rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-4 text-left">
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                      {character.name}
                    </h3>
                    <span className="text-[11px] font-black italic text-red-400 shrink-0">
                      PRIMARY: {character.primaryType}
                    </span>
                  </div>
                  {character.title && (
                    <p className="text-[11px] font-semibold text-white/60 mb-1.5">
                      {character.title}
                      {character.isCustom ? ' · Custom Card' : ''}
                    </p>
                  )}
                  <p className="text-xs text-white/75 leading-relaxed mb-3">
                    {character.lore ??
                      'A Star Stream contender ready to enter tactical scenario duels.'}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/15 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-white/65">
                      Lv. {character.level} Attributes
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 tabular-nums">
                      Stat Points: {activeUnspentStatPoints}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                    {STAT_KEYS.map((statKey) => {
                      const label = statKey.toUpperCase();
                      const val = character.stats[statKey];
                      return (
                        <div
                          key={statKey}
                          className="rounded-lg bg-black/50 border border-white/10 px-2 py-1.5 flex items-center justify-between gap-1"
                        >
                          <span className="text-[10px] font-bold text-white/55">
                            {label}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="font-black italic text-white">
                              {val}
                            </span>
                            {activeUnspentStatPoints > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpgradeCharacterStat(character.id, statKey)
                                }
                                aria-label={`Upgrade ${label}`}
                                className="w-5 h-5 rounded-md bg-amber-400 text-black flex items-center justify-center hover:bg-amber-300 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Engine Combat Stat Impact */}
                  <div className="mt-2.5 rounded-xl bg-black/50 border border-cyan-400/20 px-2.5 py-2 grid grid-cols-3 gap-x-2 gap-y-1 text-[10px] tabular-nums">
                    <span className="text-white/65">
                      HP (VIT) <strong className="text-emerald-300">{combatPreview.maxHp}</strong>
                    </span>
                    <span className="text-white/65">
                      ATK <strong className="text-red-300">{combatPreview.baseAttack}</strong>
                    </span>
                    <span className="text-white/65">
                      DEF <strong className="text-sky-300">{combatPreview.guardArmor}</strong>
                    </span>
                    <span className="text-white/65">
                      Dodge{' '}
                      <strong className="text-cyan-300">
                        {Math.round(combatPreview.dodgeChance * 100)}%
                      </strong>
                    </span>
                    <span className="text-white/65">
                      Crit{' '}
                      <strong className="text-amber-300">
                        {Math.round(combatPreview.critChance * 100)}%
                      </strong>
                    </span>
                    <span className="text-white/65">
                      Flee{' '}
                      <strong className="text-fuchsia-300">
                        {Math.round(combatPreview.fleeChance * 100)}%
                      </strong>
                    </span>
                  </div>

                  {allOwnedCharacters.length > 1 && (
                    <div className="mt-3 pt-2.5 border-t border-white/15">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55 mb-2">
                        Switch Owned Contender
                      </p>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {allOwnedCharacters.map((ownedChar) => {
                          const isCurrent = ownedChar.id === character.id;
                          return (
                            <button
                              key={ownedChar.id}
                              type="button"
                              onClick={() => onEquipCharacter(ownedChar.id)}
                              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-white text-black'
                                  : 'bg-white/10 border border-white/20 text-white/80 hover:bg-white/20'
                              }`}
                            >
                              {ownedChar.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LOCKED TAB BRUTAL SYSTEM WINDOW */}
        <AnimatePresence>
          {showLockedWindow && (
            <OrvSystemWindow
              title="ACCESS RESTRICTED"
              lines={[
                { value: 'Feature Locked: Requires Level 50' },
                { label: 'Current Level', value: `Lv. ${character.level}` },
                { label: 'Module', value: 'Constellation Spectate' },
              ]}
              buttonLabel="CLOSE"
              onAccept={() => {
                setShowLockedWindow(false);
                setActiveTab('home');
              }}
              onClose={() => {
                setShowLockedWindow(false);
                setActiveTab('home');
              }}
            />
          )}
        </AnimatePresence>

        {/* MODAL 4: INVITE ALLY TO NEBULA */}
        <AnimatePresence>
          {showInviteModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-md flex items-center justify-center px-4"
              onClick={() => setShowInviteModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[348px] rounded-3xl bg-zinc-950/95 border border-white/25 p-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.95)]"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                      INVITE ALLY TO NEBULA
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    aria-label="Close invite ally modal"
                    className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-xs text-white/65 leading-relaxed mb-3">
                  Enter a Contender&apos;s Player ID or Nebula handle to dispatch a Star Stream pact invitation.
                </p>

                <form onSubmit={handleInviteSubmit} className="space-y-3">
                  <input
                    type="text"
                    value={invitePlayerId}
                    onChange={(e) => setInvitePlayerId(e.target.value)}
                    placeholder="Player ID (e.g. Kim_Dokja#4951)"
                    autoFocus
                    className="w-full rounded-xl bg-black/70 border border-white/25 px-3.5 py-2.5 text-xs font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:bg-white/15 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!invitePlayerId.trim()}
                      className="flex-1 py-2.5 rounded-xl bg-white text-black text-[11px] font-black uppercase tracking-[0.18em] hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Send Invite
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL 5: TACTICAL GRIMOIRE & DECK VAULT OVERLAY */}
        <AnimatePresence>
          {showDeckOverlay && (() => {
            const activeDeckCards = inventoryCards.filter((c) =>
              activeDeckIds.includes(c.id)
            );
            const cursedInDeck = activeDeckCards.filter((c) => Boolean(c.isCursed)).length;
            const atkCount = activeDeckCards.filter(
              (c) => !c.isCursed && c.type === 'attack'
            ).length;
            const defCount = activeDeckCards.filter(
              (c) => !c.isCursed && c.type === 'guard'
            ).length;
            const utlCount = activeDeckCards.filter(
              (c) => !c.isCursed && c.type === 'utility'
            ).length;

            const customCategorySlugs = new Set(
              customCategories.map((cat) => cat.slug.toLowerCase())
            );
            const belongsToCustomCategory = (card: SkillCardData) => {
              const cat = (card.category || '').trim().toLowerCase();
              return Boolean(cat && customCategorySlugs.has(cat));
            };

            const sections: {
              id: string;
              title: string;
              subtitle: string;
              accent: string;
              layout: 'cursed' | 'monster' | 'shelf';
              cards: SkillCardData[];
            }[] = [
              {
                id: 'cursed',
                title: 'Abyssal Cursed Chamber',
                subtitle: 'Max 1 in Deck · Single-Use Forbidden Relics',
                accent: 'text-rose-300 border-rose-500/50',
                layout: 'cursed',
                cards: inventoryCards.filter((c) => Boolean(c.isCursed)),
              },
              ...customCategories.map((cat) => ({
                id: `cat-${cat.slug}`,
                title: cat.name,
                subtitle: cat.description || 'Admin Custom Skill Category',
                accent: 'text-fuchsia-300 border-fuchsia-400/40',
                layout: 'shelf' as const,
                cards: inventoryCards.filter(
                  (c) =>
                    !c.isCursed &&
                    (c.category || '').trim().toLowerCase() === cat.slug.toLowerCase()
                ),
              })),
              {
                id: 'attack',
                title: 'Offensive Arsenal',
                subtitle: 'STR & AGI Scaled Strikes',
                accent: 'text-red-300 border-red-400/35',
                layout: 'shelf',
                cards: inventoryCards.filter(
                  (c) =>
                    !c.isMonsterExclusive &&
                    !c.isCursed &&
                    !belongsToCustomCategory(c) &&
                    c.type === 'attack'
                ),
              },
              {
                id: 'guard',
                title: 'Aegis Wards',
                subtitle: 'VIT & CHA Fortified Barriers',
                accent: 'text-sky-300 border-sky-400/35',
                layout: 'shelf',
                cards: inventoryCards.filter(
                  (c) =>
                    !c.isMonsterExclusive &&
                    !c.isCursed &&
                    !belongsToCustomCategory(c) &&
                    c.type === 'guard'
                ),
              },
              {
                id: 'utility',
                title: 'Star Stream Surges',
                subtitle: 'WIS & LUK Probability Buffs',
                accent: 'text-emerald-300 border-emerald-400/35',
                layout: 'shelf',
                cards: inventoryCards.filter(
                  (c) =>
                    !c.isMonsterExclusive &&
                    !c.isCursed &&
                    !belongsToCustomCategory(c) &&
                    c.type === 'utility'
                ),
              },
              {
                id: 'monster',
                title: 'Monster Trophy Relics',
                subtitle: 'Exclusive Skills Dropped in PVM Hunts',
                accent: 'text-amber-300 border-amber-400/40',
                layout: 'monster',
                cards: inventoryCards.filter(
                  (c) => Boolean(c.isMonsterExclusive) && !c.isCursed
                ),
              },
            ];

            const visibleSections = sections.filter(
              (sec) => deckCategory === 'all' || deckCategory === sec.id
            );

            return (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ perspective: '1200px' }}
                className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
              >
                <motion.div
                  initial={{ rotateX: -78, scale: 0.72, opacity: 0, y: 48 }}
                  animate={{ rotateX: 0, scale: 1, opacity: 1, y: 0 }}
                  exit={{ rotateX: -68, scale: 0.78, opacity: 0, y: 36 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  style={{
                    transformOrigin: 'bottom center',
                    transformStyle: 'preserve-3d',
                    backgroundImage: `url("${DECK_BG_URL}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                  className="relative w-full max-w-[436px] h-[92vh] max-h-[800px] rounded-[28px] border-2 border-white/30 shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_40px_rgba(217,70,239,0.22)] flex flex-col overflow-hidden"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, rgba(0, 0, 0, 0.26) 20%, rgba(0, 0, 0, 0.88) 100%)',
                    }}
                  />

                  {/* Top Vault Header */}
                  <div className="relative z-10 px-3.5 pt-3.5 pb-2.5 border-b border-white/15 bg-black/70 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeckOverlay(false);
                        setSelectedDeckCard(null);
                        setDeckActionNotice(null);
                        setActiveTab('home');
                      }}
                      aria-label="Back from Deck Vault"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Back
                    </button>

                    <div className="text-right min-w-0">
                      <div className="flex items-center justify-end gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" />
                        <h2 className="text-xs font-black uppercase tracking-[0.18em] text-white">
                          TACTICAL DECK VAULT
                        </h2>
                      </div>
                      <p className="mt-0.5 text-[10px] text-white/70 tabular-nums">
                        Equipped: <strong className="text-emerald-300">{activeDeckIds.length}</strong> · Vault:{' '}
                        <strong className="text-white">{inventoryCards.length}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Pinned Active Combat Loadout Strip */}
                  <div className="relative z-10 px-3 py-2 bg-zinc-950/85 border-b border-white/15 shrink-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider tabular-nums">
                      <span className="text-white/75">Active Loadout</span>
                      <div className="flex items-center gap-2">
                        <span className="text-red-300">ATK {atkCount}</span>
                        <span className="text-sky-300">DEF {defCount}</span>
                        <span className="text-emerald-300">UTL {utlCount}</span>
                        <span className={cursedInDeck > 0 ? 'text-rose-400' : 'text-white/50'}>
                          HEX {cursedInDeck}/1
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                      {activeDeckCards.map((card) => (
                        <button
                          key={`active-chip-${card.id}`}
                          type="button"
                          onClick={() => {
                            setDeckActionNotice(null);
                            setCardInspectAction('none');
                            setSelectedDeckCard(card);
                          }}
                          className={`shrink-0 px-2.5 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            card.isCursed
                              ? 'bg-rose-950/90 border-rose-400/60 text-rose-100'
                              : card.rarity === 'Mythic'
                                ? 'bg-amber-500/20 border-amber-300/60 text-amber-100'
                                : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                          }`}
                        >
                          <span className="truncate max-w-[96px]">{card.name}</span>
                          <span className="text-[9px] text-cyan-300 font-mono">
                            Lv.{card.level ?? 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic Category Filter Rail */}
                  <div className="relative z-10 px-3 py-2 bg-black/60 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'cursed', label: 'Cursed' },
                      ...customCategories.map((cat) => ({
                        id: `cat-${cat.slug}`,
                        label: cat.name,
                      })),
                      { id: 'attack', label: 'Attack' },
                      { id: 'guard', label: 'Guard' },
                      { id: 'utility', label: 'Utility' },
                      { id: 'monster', label: 'Monster' },
                    ].map(({ id, label }) => {
                      const selected = deckCategory === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setDeckCategory(id)}
                          className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                            selected
                              ? id === 'cursed'
                                ? 'bg-rose-500 text-white'
                                : 'bg-white text-black'
                              : id === 'cursed'
                                ? 'bg-rose-950/70 border border-rose-400/45 text-rose-200 hover:text-white'
                                : 'bg-white/10 border border-white/20 text-white/75 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Redesigned Asymmetric Vault Chambers & 2-Column Collector Shelves */}
                  <div className="relative z-10 flex-1 overflow-y-auto px-3 py-4 space-y-6 no-scrollbar">
                    {visibleSections.map((section) => {
                      if (section.cards.length === 0 && deckCategory === 'all' && section.id !== 'monster') {
                        return null;
                      }

                      return (
                        <section
                          key={section.id}
                          aria-label={section.title}
                          className={`rounded-2xl p-3 border ${
                            section.layout === 'cursed'
                              ? 'bg-gradient-to-b from-rose-950/65 via-black/80 to-purple-950/60 border-rose-500/45 shadow-[0_0_28px_rgba(225,29,72,0.25)]'
                              : section.layout === 'monster'
                                ? 'bg-amber-950/20 border-amber-400/30'
                                : 'bg-black/50 border-white/15'
                          }`}
                        >
                          <div className={`flex items-baseline justify-between gap-2 pb-2 mb-3 border-b ${section.accent}`}>
                            <div className="min-w-0">
                              <h3 className="text-[11px] font-black uppercase tracking-[0.18em] truncate">
                                {section.title}
                              </h3>
                              <p className="text-[10px] text-white/55 truncate">
                                {section.subtitle}
                              </p>
                            </div>
                            <span className="text-[10px] font-black text-white/80 tabular-nums shrink-0">
                              {section.cards.length}
                            </span>
                          </div>

                          {section.cards.length === 0 ? (
                            <p className="py-2 text-[11px] text-white/55">
                              {section.id === 'monster'
                                ? 'Defeat PVM monsters for a lucky chance to claim exclusive drops.'
                                : 'No cards in this category yet.'}
                            </p>
                          ) : section.layout === 'monster' ? (
                            /* Monster Trophy Horizontal Showcase Rail */
                            <div className="flex items-start gap-3 overflow-x-auto pb-4 pt-1 no-scrollbar">
                              {section.cards.map((skill) => {
                                const inDeck = activeDeckIds.includes(skill.id);
                                return (
                                  <div
                                    key={skill.id}
                                    className="shrink-0 w-[138px] rounded-2xl bg-black/70 border border-amber-400/30 p-2.5 flex flex-col items-center gap-2"
                                  >
                                    <SkillCard
                                      skill={skill}
                                      interactiveMode="showcase"
                                      showReflection={false}
                                      onCardClick={() => {
                                        setDeckActionNotice(null);
                                        setCardInspectAction('none');
                                        setSelectedDeckCard(skill);
                                      }}
                                    />
                                    <div className="w-full flex items-center justify-between text-[10px] font-bold">
                                      <span className={inDeck ? 'text-emerald-300' : 'text-white/55'}>
                                        {inDeck ? '✓ In Deck' : 'Reserve'}
                                      </span>
                                      <span className="text-amber-300 font-mono">
                                        Lv.{skill.level ?? 1}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* 2-Column Collector Showcase Shelves (Gives Cursed Bats & Mythic Frames Room to Breathe) */
                            <div className="grid grid-cols-2 gap-3">
                              {section.cards.map((skill, idx) => {
                                const inDeck = activeDeckIds.includes(skill.id);
                                return (
                                  <motion.div
                                    key={skill.id}
                                    initial={{ opacity: 0, y: 14, scale: 0.94 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                      delay: Math.min(0.22, idx * 0.03),
                                      duration: 0.22,
                                    }}
                                    className={`relative rounded-2xl border p-2.5 flex flex-col items-center gap-2.5 overflow-visible ${
                                      skill.isCursed
                                        ? 'bg-black/75 border-rose-500/45 pt-5 pb-3'
                                        : skill.rarity === 'Mythic'
                                          ? 'bg-amber-950/20 border-amber-300/45'
                                          : skill.rarity === 'Rare'
                                            ? 'bg-sky-950/25 border-sky-400/35'
                                            : 'bg-white/[0.04] border-white/15'
                                    }`}
                                  >
                                    <div className={`relative overflow-visible ${skill.isCursed ? 'py-2' : 'py-1'}`}>
                                      <SkillCard
                                        skill={skill}
                                        interactiveMode="showcase"
                                        showReflection={false}
                                        onCardClick={() => {
                                          setDeckActionNotice(null);
                                          setCardInspectAction('none');
                                          setSelectedDeckCard(skill);
                                        }}
                                      />
                                    </div>

                                    <div className="w-full flex items-center justify-between gap-1 text-[10px] font-bold pt-1 border-t border-white/10">
                                      <span className="truncate text-white/85">
                                        {skill.rarity ?? 'Common'}
                                      </span>
                                      {inDeck ? (
                                        <span className="inline-flex items-center gap-0.5 text-emerald-300 shrink-0">
                                          <Check className="w-3 h-3" aria-hidden="true" />
                                          Deck
                                        </span>
                                      ) : (
                                        <span className="text-white/50 shrink-0">
                                          Reserve
                                        </span>
                                      )}
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                      );
                    })}

                    {recentGifts.length > 0 && (
                      <div className="rounded-2xl bg-black/55 border border-white/15 p-3 space-y-1">
                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-cyan-300">
                          Recent Sent Gifts
                        </p>
                        {recentGifts.slice(0, 3).map((g) => (
                          <p key={g.id} className="text-[11px] text-white/75">
                            Gifted <strong>{g.cardName}</strong> to {g.recipientName}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative z-10 px-4 py-2.5 border-t border-white/15 bg-black/70 backdrop-blur-md text-center shrink-0">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                      Tap any card to equip, inspect buffs, sell, or gift
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* MODAL 6: SKILL CARD DETAIL INSPECTOR (EQUIP, SELL ON MARKET, OR GIFT) */}
        <AnimatePresence>
          {selectedDeckCard && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[135] bg-black/85 backdrop-blur-md flex items-center justify-center px-4 py-5 overflow-y-auto"
              onClick={() => {
                setSelectedDeckCard(null);
                setDeckActionNotice(null);
                setCardInspectAction('none');
              }}
            >
              <motion.div
                initial={{ scale: 0.88, opacity: 0, y: 14 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 14 }}
                transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[356px] max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl bg-zinc-950/95 border border-white/30 p-5 text-white shadow-[0_28px_70px_rgba(0,0,0,0.95)] flex flex-col items-center"
              >
                <div className="w-full flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeckCard(null);
                      setDeckActionNotice(null);
                      setCardInspectAction('none');
                    }}
                    aria-label="Back from skill detail modal"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/60">
                    {selectedDeckCard.isCursed
                      ? 'CURSED · 1X USE'
                      : `${selectedDeckCard.rarity ?? 'Standard'} · ${selectedDeckCard.type}`}
                  </span>
                </div>

                {/* Enlarged Full Card Art */}
                <div className="scale-105 mt-2 mb-5">
                  <SkillCard skill={selectedDeckCard} interactiveMode="showcase" />
                </div>

                <div className="w-full mt-2 space-y-2.5 text-left">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black uppercase tracking-wide text-white">
                        {selectedDeckCard.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-400/15 border border-cyan-300/35 text-[10px] font-black text-cyan-200 tabular-nums shrink-0">
                        Lv. {selectedDeckCard.level ?? 1}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-white/75 leading-relaxed">
                      {selectedDeckCard.buffDescription ||
                        selectedDeckCard.lore ||
                        'A tactical Star Stream stigma etched onto obsidian parchment for close-quarters scenario duels.'}
                    </p>
                    {selectedDeckCard.category && (
                      <span className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
                        Category: {selectedDeckCard.category}
                      </span>
                    )}
                  </div>

                  {/* Auto-Leveling Skill Progression Bar (No Manual Stat Points) */}
                  <div className="rounded-2xl bg-cyan-950/25 border border-cyan-400/25 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] tabular-nums">
                      <span className="font-black uppercase tracking-[0.14em] text-cyan-300">
                        Auto-Buff Mastery · Uses: {selectedDeckCard.usageCount ?? 0}
                      </span>
                      <span className="font-bold text-white/80">
                        {selectedDeckCard.xp ?? 0} / {engineConfig.skillXpPerLevel} XP
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              ((selectedDeckCard.xp ?? 0) /
                                Math.max(1, engineConfig.skillXpPerLevel)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="text-[10px] text-white/60">
                      Buff auto-increases with frequent battle use &amp; post-battle XP.
                    </p>
                  </div>

                  {selectedDeckCard.isCursed && (
                    <div className="rounded-2xl bg-rose-950/60 border border-rose-400/50 p-3">
                      <span className="block text-[10px] font-black uppercase tracking-[0.18em] text-rose-300 mb-1">
                        CURSED PENALTY · SINGLE-USE PER BATTLE
                      </span>
                      <p className="text-[11px] font-semibold text-rose-100 leading-relaxed">
                        {selectedDeckCard.cursePenaltyText ??
                          'Inflicts severe self-backlash upon activation and vanishes after 1 use per duel.'}
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl bg-white/[0.06] border border-white/15 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300 mb-1">
                      {selectedDeckCard.type === 'guard' ? (
                        <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Sword className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      EXACT DAMAGE / MATH
                    </div>
                    <p className="font-mono text-[11px] text-white/90 leading-relaxed">
                      {selectedDeckCard.mathBreakdown ??
                        `${selectedDeckCard.effect} applied directly during Clash resolution.`}
                    </p>
                  </div>

                  {deckActionNotice && (
                    <p
                      role="status"
                      className="text-[11px] font-bold text-center text-emerald-300"
                    >
                      {deckActionNotice}
                    </p>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSetInDeck(selectedDeckCard)}
                    className={`w-full py-2.5 rounded-full text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      activeDeckIds.includes(selectedDeckCard.id)
                        ? 'bg-emerald-400 text-black hover:bg-emerald-300'
                        : 'bg-white text-black hover:bg-zinc-200'
                    }`}
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    {activeDeckIds.includes(selectedDeckCard.id)
                      ? 'Set in Deck (Equipped)'
                      : 'Set in Deck'}
                  </motion.button>

                  {/* Sell on Exchange & Gift Out Buttons */}
                  {inventoryCards.some((c) => c.id === selectedDeckCard.id) && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCardInspectAction((prev) =>
                            prev === 'sell' ? 'none' : 'sell'
                          )
                        }
                        className={`py-2 rounded-full border text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          cardInspectAction === 'sell'
                            ? 'bg-amber-400 text-black border-amber-300'
                            : 'bg-white/10 border-white/25 text-white hover:bg-white/15'
                        }`}
                      >
                        <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                        Sell
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCardInspectAction((prev) =>
                            prev === 'gift' ? 'none' : 'gift'
                          )
                        }
                        className={`py-2 rounded-full border text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          cardInspectAction === 'gift'
                            ? 'bg-cyan-400 text-black border-cyan-300'
                            : 'bg-white/10 border-white/25 text-white hover:bg-white/15'
                        }`}
                      >
                        <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                        Gift
                      </button>
                    </div>
                  )}

                  {cardInspectAction === 'sell' && (
                    <div className="rounded-2xl bg-black/65 border border-amber-400/35 p-3 space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Asking Price (Coins)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          value={sellAskingPrice}
                          onChange={(e) => setSellAskingPrice(e.target.value)}
                          aria-label="Asking price in coins"
                          className="w-24 rounded-lg bg-black/70 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const priceNum = Number(sellAskingPrice) || 0;
                            const res = onSellCardToMarket(
                              selectedDeckCard.id,
                              priceNum
                            );
                            setDeckActionNotice(res.message);
                            if (res.ok) {
                              setCardInspectAction('none');
                              setSelectedDeckCard(null);
                            }
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 text-black text-[11px] font-black uppercase cursor-pointer hover:bg-amber-300"
                        >
                          List on Exchange
                        </button>
                      </div>
                      <p className="text-[10px] text-white/60 tabular-nums">
                        {Math.round(engineConfig.marketFeeRate * 100)}% Fee:{' '}
                        {calculateMarketFee(
                          Number(sellAskingPrice) || 0,
                          engineConfig.marketFeeRate
                        )}{' '}
                        coins · You receive{' '}
                        {Math.max(
                          0,
                          Math.round(Number(sellAskingPrice) || 0) -
                            calculateMarketFee(
                              Number(sellAskingPrice) || 0,
                              engineConfig.marketFeeRate
                            )
                        )}{' '}
                        coins
                      </p>
                    </div>
                  )}

                  {cardInspectAction === 'gift' && (
                    <div className="rounded-2xl bg-black/65 border border-cyan-400/35 p-3 space-y-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Recipient Contender Handle
                      </label>
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {allies.map((ally) => (
                          <button
                            key={ally.id}
                            type="button"
                            onClick={() => setGiftRecipient(ally.name)}
                            className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                              giftRecipient === ally.name
                                ? 'bg-cyan-400 text-black border-cyan-300'
                                : 'bg-white/10 border-white/20 text-white/80'
                            }`}
                          >
                            {ally.name}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={giftRecipient}
                          onChange={(e) => setGiftRecipient(e.target.value)}
                          placeholder="Contender handle"
                          aria-label="Gift recipient handle"
                          className="flex-1 min-w-0 rounded-lg bg-black/70 border border-white/25 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onGiftCardToAlly(
                              selectedDeckCard.id,
                              giftRecipient
                            );
                            setDeckActionNotice(res.message);
                            if (res.ok) {
                              setCardInspectAction('none');
                              setSelectedDeckCard(null);
                            }
                          }}
                          className="py-1.5 px-3 rounded-lg bg-cyan-400 text-black text-[11px] font-black uppercase cursor-pointer hover:bg-cyan-300 shrink-0"
                        >
                          Send Gift
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
