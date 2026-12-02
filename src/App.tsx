import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Layers,
  Lock,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sword,
} from 'lucide-react';
import { ArenaBackdropLayer } from './components/ArenaBackdropLayer';
import { ArenaVfxCanvas, ArenaVfxCanvasHandle } from './components/ArenaVfxCanvas';
import { CharacterCard } from './components/CharacterCard';
import { Dashboard } from './components/Dashboard';
import { PvmEncounterModal } from './components/PvmEncounterModal';
import { SkillCard } from './components/SkillCard';
import { OrvSystemWindow } from './components/OrvSystemWindow';
import { pullPackCards, STARTER_INVENTORY } from './data/skills';
import { CHARACTER_CATALOG, STARTER_CHARACTER_ID } from './data/characters';
import { DEFAULT_PVP_ARENA } from './data/arenas';
import {
  createMonsterFighterCharacter,
  evaluateHiddenScenarioTrigger,
  getMonsterBadOmenArena,
  getMonsterVictoryRewards,
  pickMonsterExclusiveSkill,
  rollMonsterEncounter,
  rollMonsterSkillDrop,
  shouldHideMonsterInfo,
} from './utils/pvmEngine';
import {
  createCustomCharacterCard,
  CustomCharacterInput,
  getAllOwnedCharacters,
  pickArenaOpponent,
  purchaseCatalogCharacter,
  resolveActiveCharacter,
} from './utils/characterStore';
import {
  ApiError,
  buyMarketListing,
  getMarketListings,
  hasSessionToken,
  loginPlayer,
  openPackApi,
  reportBattleResult,
  toggleDeckCardApi,
} from './api/client';
import { useDropZone } from './hooks/useDropZone';
import {
  ArenaBackdropConfig,
  ArenaFighterState,
  BattleMode,
  BattleResultResponse,
  Character,
  CombatAction,
  MarketListing,
  MonsterDefinition,
  PlayerProfile,
  SkillCardData,
  TurnPhase,
} from './types';

const DARK_CARD_BACK_URL =
  '/assets/aistudio/Dark_tarot_card_back_design_symmetrical_pattern_glowing_red_da5f7ebf.jpg';
const KNIGHT_PORTRAIT_URL =
  '/assets/aistudio/Dark_fantasy_character_portrait_glowing_red_eyes_wearing_a_h_e6a7beac.jpg';
const NINJA_PORTRAIT_URL =
  '/src/assets/images/tide_phantom_cyan_1795949967159.jpg';

const INITIAL_OPPONENT: ArenaFighterState = {
  character: {
    id: 'opp-sera-02',
    name: 'Shadow Shinobi',
    level: 94,
    primaryType: 'AGI',
    stats: {
      str: 74,
      agi: 99,
      wis: 86,
      vit: 78,
      cha: 85,
      luk: 92,
    },
    currentVit: 78,
    maxVit: 78,
    imageUrl: NINJA_PORTRAIT_URL,
  },
  handCount: 3,
  deckCount: 10,
  graveyardCount: 0,
};

const INITIAL_PLAYER: ArenaFighterState = {
  character: {
    id: 'ply-kaelen-01',
    name: 'Abyssal Knight',
    level: 96,
    primaryType: 'STR',
    stats: {
      str: 98,
      agi: 76,
      wis: 62,
      vit: 91,
      cha: 74,
      luk: 79,
    },
    currentVit: 91,
    maxVit: 91,
    imageUrl: KNIGHT_PORTRAIT_URL,
  },
  handCount: 3,
  deckCount: 10,
  graveyardCount: 0,
};

const OPPONENT_SKILL_POOL: Omit<SkillCardData, 'id'>[] = [
  { name: 'Phantom Kunai', cost: 2, effect: '+5 DMG next hit', type: 'attack', bonusDamage: 5 },
  { name: 'Smoke Veil', cost: 1, effect: 'Block +6 DMG', type: 'guard', bonusBlock: 6 },
  { name: 'Shadow Reflex', cost: 1, effect: '+4 Power boost', type: 'utility', bonusDamage: 4 },
];

function shuffleCards(cards: SkillCardData[]): SkillCardData[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface FloatingPop {
  id: number;
  text: string;
  tone: 'damage' | 'block';
}

const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  id: 'ply-kaelen-01',
  telegram_id: 'tg-preview-kaelen',
  username: 'Abyssal_Kaelen',
  level: 4,
  coins: 1200,
  xp: 420,
  wins: 0,
  losses: 0,
};

function normalizePlayerProfile(
  raw: Partial<PlayerProfile> | null | undefined,
  fallback: PlayerProfile = DEFAULT_PLAYER_PROFILE
): PlayerProfile {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : fallback.id,
    telegram_id:
      typeof raw.telegram_id === 'string' && raw.telegram_id
        ? raw.telegram_id
        : fallback.telegram_id,
    username:
      typeof raw.username === 'string' && raw.username
        ? raw.username
        : fallback.username,
    level: typeof raw.level === 'number' && Number.isFinite(raw.level) ? raw.level : fallback.level,
    coins: typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? raw.coins : fallback.coins,
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? raw.xp : fallback.xp,
    wins: typeof raw.wins === 'number' && Number.isFinite(raw.wins) ? raw.wins : fallback.wins,
    losses: typeof raw.losses === 'number' && Number.isFinite(raw.losses) ? raw.losses : fallback.losses,
  };
}

const CHARACTER_STORAGE_KEY = 'the_tide_character_store_v1';

interface PersistedCharacterState {
  ownedCharacterIds: string[];
  customCharacters: Character[];
  activeCharacterId: string;
  coins?: number;
  xp?: number;
  level?: number;
  wins?: number;
  losses?: number;
  pvmVictories?: number;
  unlockedMonsterSkills?: SkillCardData[];
}

function loadPersistedCharacterState(): PersistedCharacterState {
  if (typeof window === 'undefined') {
    return {
      ownedCharacterIds: [STARTER_CHARACTER_ID],
      customCharacters: [],
      activeCharacterId: STARTER_CHARACTER_ID,
      pvmVictories: 0,
      unlockedMonsterSkills: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (!raw) {
      return {
        ownedCharacterIds: [STARTER_CHARACTER_ID],
        customCharacters: [],
        activeCharacterId: STARTER_CHARACTER_ID,
        pvmVictories: 0,
        unlockedMonsterSkills: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedCharacterState>;
    const ownedIds = Array.isArray(parsed.ownedCharacterIds)
      ? parsed.ownedCharacterIds.filter((id): id is string => typeof id === 'string')
      : [STARTER_CHARACTER_ID];
    if (!ownedIds.includes(STARTER_CHARACTER_ID)) {
      ownedIds.unshift(STARTER_CHARACTER_ID);
    }
    const customChars = Array.isArray(parsed.customCharacters)
      ? parsed.customCharacters.filter(
          (c): c is Character => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
        )
      : [];
    const activeId =
      typeof parsed.activeCharacterId === 'string' && parsed.activeCharacterId
        ? parsed.activeCharacterId
        : STARTER_CHARACTER_ID;
    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
        ? parsed.coins
        : undefined;
    const xp =
      typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0
        ? parsed.xp
        : undefined;
    const level =
      typeof parsed.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1
        ? parsed.level
        : undefined;
    const wins =
      typeof parsed.wins === 'number' && Number.isFinite(parsed.wins) && parsed.wins >= 0
        ? parsed.wins
        : undefined;
    const losses =
      typeof parsed.losses === 'number' && Number.isFinite(parsed.losses) && parsed.losses >= 0
        ? parsed.losses
        : undefined;
    const pvmVictories =
      typeof parsed.pvmVictories === 'number' && Number.isFinite(parsed.pvmVictories) && parsed.pvmVictories >= 0
        ? parsed.pvmVictories
        : 0;
    const unlockedMonsterSkills = Array.isArray(parsed.unlockedMonsterSkills)
      ? parsed.unlockedMonsterSkills.filter(
          (c): c is SkillCardData => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
        )
      : [];
    return {
      ownedCharacterIds: ownedIds,
      customCharacters: customChars,
      activeCharacterId: activeId,
      coins,
      xp,
      level,
      wins,
      losses,
      pvmVictories,
      unlockedMonsterSkills,
    };
  } catch {
    return {
      ownedCharacterIds: [STARTER_CHARACTER_ID],
      customCharacters: [],
      activeCharacterId: STARTER_CHARACTER_ID,
      pvmVictories: 0,
      unlockedMonsterSkills: [],
    };
  }
}

export default function App() {
  const [initialCharState] = useState<PersistedCharacterState>(() =>
    loadPersistedCharacterState()
  );
  const [screen, setScreen] = useState<'dashboard' | 'arena'>('dashboard');
  const [showSystemWindow, setShowSystemWindow] = useState(false);

  // Authenticated Player Profile & Backend Sync State
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => ({
    ...DEFAULT_PLAYER_PROFILE,
    coins: initialCharState.coins ?? DEFAULT_PLAYER_PROFILE.coins,
    xp: initialCharState.xp ?? DEFAULT_PLAYER_PROFILE.xp,
    level: initialCharState.level ?? DEFAULT_PLAYER_PROFILE.level,
    wins: initialCharState.wins ?? DEFAULT_PLAYER_PROFILE.wins,
    losses: initialCharState.losses ?? DEFAULT_PLAYER_PROFILE.losses,
  }));
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  // Character Store & Custom Character Roster State
  const [ownedCharacterIds, setOwnedCharacterIds] = useState<string[]>(
    initialCharState.ownedCharacterIds
  );
  const [customCharacters, setCustomCharacters] = useState<Character[]>(
    initialCharState.customCharacters
  );
  const [activeCharacterId, setActiveCharacterId] = useState<string>(
    initialCharState.activeCharacterId
  );

  // Market State
  const [marketListings, setMarketListings] = useState<MarketListing[]>([]);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [buyingListingId, setBuyingListingId] = useState<string | null>(null);
  const [marketNotice, setMarketNotice] = useState<string | null>(null);

  // Persistent Player Skill Inventory, Monster Drops & Active Arena Deck
  const [unlockedMonsterSkills, setUnlockedMonsterSkills] = useState<SkillCardData[]>(
    initialCharState.unlockedMonsterSkills ?? []
  );
  const [pvmVictories, setPvmVictories] = useState<number>(
    initialCharState.pvmVictories ?? 0
  );
  const [inventoryCards, setInventoryCards] = useState<SkillCardData[]>(() => [
    ...(initialCharState.unlockedMonsterSkills ?? []),
    ...STARTER_INVENTORY,
  ]);
  const [activeDeckIds, setActiveDeckIds] = useState<string[]>(() => [
    ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
    ...STARTER_INVENTORY.map((c) => c.id),
  ]);

  // PVM & Dynamic 10-Arena Scenario State
  const [battleMode, setBattleMode] = useState<BattleMode>('pvp');
  const [showPvmModal, setShowPvmModal] = useState(false);
  const [pvmOmenMonster, setPvmOmenMonster] = useState<MonsterDefinition>(() =>
    rollMonsterEncounter()
  );
  const [activeMonster, setActiveMonster] = useState<MonsterDefinition | null>(null);
  const [activeArena, setActiveArena] = useState<ArenaBackdropConfig>(DEFAULT_PVP_ARENA);
  const [turnNumber, setTurnNumber] = useState(1);
  const [triggeredScenarioIds, setTriggeredScenarioIds] = useState<string[]>([]);
  const [scenarioTriggerBanner, setScenarioTriggerBanner] =
    useState<ArenaBackdropConfig | null>(null);
  const [monsterDropCard, setMonsterDropCard] = useState<SkillCardData | null>(null);

  const [opponent, setOpponent] = useState<ArenaFighterState>(INITIAL_OPPONENT);
  const [player, setPlayer] = useState<ArenaFighterState>(INITIAL_PLAYER);
  const [hand, setHand] = useState<SkillCardData[]>(() => STARTER_INVENTORY.slice(0, 2));
  const [playerDeck, setPlayerDeck] = useState<SkillCardData[]>(() =>
    STARTER_INVENTORY.slice(2)
  );
  const [, setPlayerGraveyard] = useState<SkillCardData[]>([]);

  const [turn, setTurn] = useState<TurnPhase>('DRAW_PHASE');
  const [playerAction, setPlayerAction] = useState<CombatAction | null>(null);
  const [opponentAction, setOpponentAction] = useState<CombatAction | null>(null);
  const [opponentLockedIn, setOpponentLockedIn] = useState(false);

  const [playerZoneSkill, setPlayerZoneSkill] = useState<SkillCardData | null>(null);
  const [opponentZoneSkill, setOpponentZoneSkill] = useState<SkillCardData | null>(null);

  // Draw Phase & Graveyard Flight Animations
  const [isDrawingCard, setIsDrawingCard] = useState(false);
  const [graveyardFlyingSkill, setGraveyardFlyingSkill] = useState<SkillCardData | null>(null);
  const [graveyardPulse, setGraveyardPulse] = useState(false);

  const [poppedSkillId, setPoppedSkillId] = useState<string | null>(null);
  const [isDraggingSkill, setIsDraggingSkill] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [isClashFlash, setIsClashFlash] = useState(false);

  // Advanced Game-Engine VFX States
  const [isTimeDilation, setIsTimeDilation] = useState(false);
  const [isChromaticAberration, setIsChromaticAberration] = useState(false);
  const [isCritCrimsonFlash, setIsCritCrimsonFlash] = useState(false);
  const [critShockwaveId, setCritShockwaveId] = useState<number | null>(null);
  const [shieldImpactId, setShieldImpactId] = useState<number | null>(null);
  const [isSkillWarpActive, setIsSkillWarpActive] = useState(false);

  const [playerPop, setPlayerPop] = useState<FloatingPop | null>(null);
  const [opponentPop, setOpponentPop] = useState<FloatingPop | null>(null);
  const [matchResult, setMatchResult] = useState<'VICTORY' | 'DEFEAT' | null>(null);
  const [battleRewards, setBattleRewards] = useState<BattleResultResponse | null>(null);

  const {
    dropZoneRef: playerDropZoneRef,
    isOver: isHoveringPlayerZone,
    updateHover,
    checkDrop,
    resetHover,
  } = useDropZone(20);

  const arenaPitRef = useRef<HTMLDivElement>(null);
  const opponentCardBoxRef = useRef<HTMLDivElement>(null);
  const playerCardBoxRef = useRef<HTMLDivElement>(null);
  const vfxCanvasRef = useRef<ArenaVfxCanvasHandle>(null);

  const timersRef = useRef<number[]>([]);
  const oppSkillCounterRef = useRef(0);
  const playerDeckRef = useRef<SkillCardData[]>(playerDeck);

  useEffect(() => {
    playerDeckRef.current = playerDeck;
  }, [playerDeck]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const refreshMarketListings = async () => {
    setIsLoadingListings(true);
    try {
      const listings = await getMarketListings();
      setMarketListings(listings);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SUPABASE_NOT_CONFIGURED') {
        setMarketListings([]);
      }
    } finally {
      setIsLoadingListings(false);
    }
  };

  // Authenticate with Express /api/auth/login on app load
  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      try {
        const authData = await loginPlayer();
        if (!active) return;
        setPlayerProfile((prev) => normalizePlayerProfile(authData?.player, prev));
        const cards = Array.isArray(authData?.cards) ? authData.cards : [];
        if (cards.length > 0) {
          setInventoryCards([...(initialCharState.unlockedMonsterSkills ?? []), ...cards]);
          const equippedIds = cards
            .filter((card) => card.isInDeck)
            .map((card) => card.id);
          setActiveDeckIds(
            equippedIds.length >= 3
              ? [
                  ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
                  ...equippedIds,
                ]
              : [
                  ...(initialCharState.unlockedMonsterSkills ?? []).map((c) => c.id),
                  ...cards.slice(0, 7).map((card) => card.id),
                ]
          );
        }
        setBackendNotice(null);
        await refreshMarketListings();
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.code === 'SUPABASE_NOT_CONFIGURED') {
          setBackendNotice('Connect Supabase keys in .env to enable live DB persistence.');
        } else {
          setBackendNotice('Running in offline preview mode until backend API is reachable.');
        }
      } finally {
        if (active) setIsAuthenticating(false);
      }
    }
    bootstrapSession();
    return () => {
      active = false;
    };
  }, [initialCharState.unlockedMonsterSkills]);

  useEffect(() => {
    try {
      const payload: PersistedCharacterState = {
        ownedCharacterIds,
        customCharacters,
        activeCharacterId,
        coins: playerProfile.coins,
        xp: playerProfile.xp,
        level: playerProfile.level,
        wins: playerProfile.wins,
        losses: playerProfile.losses,
        pvmVictories,
        unlockedMonsterSkills,
      };
      window.localStorage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode failures gracefully
    }
  }, [
    ownedCharacterIds,
    customCharacters,
    activeCharacterId,
    playerProfile.coins,
    playerProfile.xp,
    playerProfile.level,
    playerProfile.wins,
    playerProfile.losses,
    pvmVictories,
    unlockedMonsterSkills,
  ]);

  const handlePurchaseCharacter = (characterId: string) => {
    const result = purchaseCatalogCharacter({
      coins: playerProfile.coins,
      ownedIds: ownedCharacterIds,
      characterId,
      catalog: CHARACTER_CATALOG,
    });

    if (!result.ok) {
      return { ok: false, message: result.error };
    }

    setPlayerProfile((prev) => ({
      ...prev,
      coins: result.nextCoins,
    }));
    setOwnedCharacterIds(result.nextOwnedIds);
    setActiveCharacterId(result.character.id);
    return {
      ok: true,
      message: `Purchased and equipped ${result.character.name} for 10 coins!`,
    };
  };

  const handleEquipCharacter = (characterId: string) => {
    setActiveCharacterId(characterId);
  };

  const handleCreateCustomCharacter = (input: CustomCharacterInput) => {
    const result = createCustomCharacterCard({
      input,
      coins: playerProfile.coins,
      level: playerProfile.level,
    });

    if (!result.ok) {
      return { ok: false, message: result.error };
    }

    setPlayerProfile((prev) => ({
      ...prev,
      coins: result.nextCoins,
    }));
    setCustomCharacters((prev) => [result.character, ...prev]);
    setActiveCharacterId(result.character.id);
    return {
      ok: true,
      message: `Created & equipped custom card "${result.character.name}" for 10 coins!`,
    };
  };

  const handleToggleDeckCard = async (cardId: string) => {
    const currentlyInDeck = activeDeckIds.includes(cardId);
    if (currentlyInDeck && activeDeckIds.length <= 3) return;

    const nextInDeck = !currentlyInDeck;
    setActiveDeckIds((prev) =>
      nextInDeck ? [...prev, cardId] : prev.filter((id) => id !== cardId)
    );

    if (hasSessionToken()) {
      try {
        await toggleDeckCardApi(cardId, nextInDeck);
      } catch (err) {
        console.error('Failed to sync deck card toggle:', err);
      }
    }
  };

  const handleOpenPack = async (): Promise<SkillCardData[]> => {
    if (hasSessionToken()) {
      try {
        const serverCards = await openPackApi();
        setInventoryCards((prev) => [...serverCards, ...prev]);
        return serverCards;
      } catch (err) {
        console.error('Server pack open failed, using local fallback:', err);
      }
    }
    const pulled = pullPackCards(3);
    setInventoryCards((prev) => [...pulled, ...prev]);
    return pulled;
  };

  const handleBuyListing = async (listingId: string) => {
    if (!hasSessionToken()) {
      setMarketNotice('Authenticate with Supabase backend to purchase listings.');
      return;
    }
    setBuyingListingId(listingId);
    setMarketNotice(null);
    try {
      const result = await buyMarketListing(listingId);
      if (result?.player) {
        setPlayerProfile((prev) => normalizePlayerProfile(result.player, prev));
      }
      if (result?.card) {
        setInventoryCards((prev) => [result.card!, ...prev]);
      }
      setMarketListings((prev) => prev.filter((item) => item.id !== listingId));
      setMarketNotice(
        `Purchased card for ${result.purchase.price.toLocaleString()} coins (${result.purchase.taxDeducted} Dokkaebi Tax).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Purchase failed';
      setMarketNotice(msg);
    } finally {
      setBuyingListingId(null);
    }
  };

  // Auto-Draw Phase at the start of the player's turn
  useEffect(() => {
    if (screen !== 'arena' || turn !== 'DRAW_PHASE' || matchResult) return;

    const startTimer = window.setTimeout(() => {
      const currentDeck = playerDeckRef.current;
      if (currentDeck.length === 0) {
        setTurn('PLAYER_TURN');
        return;
      }

      const [drawnCard, ...restDeck] = currentDeck;
      playerDeckRef.current = restDeck;
      setPlayerDeck(restDeck);
      setPlayer((prev) => ({
        ...prev,
        deckCount: restDeck.length,
      }));
      setIsDrawingCard(true);

      const landTimer = window.setTimeout(() => {
        setIsDrawingCard(false);
        setHand((prev) => [
          ...prev,
          { ...drawnCard, id: `${drawnCard.id}-match-${Date.now()}` },
        ]);
        setTurn('PLAYER_TURN');
      }, 460);

      timersRef.current.push(landTimer);
    }, 260);

    return () => {
      window.clearTimeout(startTimer);
    };
  }, [screen, turn, matchResult]);

  const getArenaRelativeCenter = (
    targetEl: HTMLElement | null,
    fallbackX: number,
    fallbackY: number
  ) => {
    const arenaEl = arenaPitRef.current;
    if (!arenaEl || !targetEl) return { x: fallbackX, y: fallbackY };
    const arenaRect = arenaEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const scaleX = arenaEl.offsetWidth > 0 ? arenaRect.width / arenaEl.offsetWidth : 1;
    const scaleY = arenaEl.offsetHeight > 0 ? arenaRect.height / arenaEl.offsetHeight : 1;
    return {
      x: (targetRect.left + targetRect.width / 2 - arenaRect.left) / scaleX,
      y: (targetRect.top + targetRect.height / 2 - arenaRect.top) / scaleY,
    };
  };

  const triggerSkillActivationWarp = () => {
    setIsSkillWarpActive(true);
    scheduleTimeout(() => setIsSkillWarpActive(false), 500);
  };

  const equipSkillCard = (skill: SkillCardData) => {
    if (turn !== 'PLAYER_TURN' || matchResult) return;
    setHand((prev) => {
      const filtered = prev.filter((item) => item.id !== skill.id);
      return playerZoneSkill ? [...filtered, playerZoneSkill] : filtered;
    });
    setPlayerZoneSkill(skill);
    setPoppedSkillId(null);
    triggerSkillActivationWarp();
  };

  const handleUnequipSkillToHand = () => {
    if (turn !== 'PLAYER_TURN' || matchResult || !playerZoneSkill) return;
    const returningSkill = playerZoneSkill;
    setPlayerZoneSkill(null);
    setHand((prev) => [...prev, returningSkill]);
    setPoppedSkillId(null);
  };

  const handleSkillDrop = (skill: SkillCardData, point: { x: number; y: number }) => {
    setIsDraggingSkill(false);
    const hit = checkDrop(point);

    if (hit && turn === 'PLAYER_TURN' && !matchResult) {
      equipSkillCard(skill);
    }
  };

  const handleLockIn = () => {
    if (turn !== 'PLAYER_TURN' || !playerAction || matchResult) return;

    const roundPlayerSkill = playerZoneSkill;
    const currentOppVit = opponent.character.currentVit;
    const currentPlayerVit = player.character.currentVit;
    let resolvedOppVit = currentOppVit;
    let resolvedPlayerVit = currentPlayerVit;

    // PHASE 2: OPPONENT_THINKING
    setTurn('OPPONENT_THINKING');
    setOpponentLockedIn(false);

    // After 1.5s thinking delay, AI picks action & plays a Skill Card into OPPONENT SKILL ZONE
    scheduleTimeout(() => {
      const aiChoice: CombatAction = Math.random() < 0.5 ? 'ATTACK' : 'GUARD';
      oppSkillCounterRef.current += 1;
      const roundOppSkill: SkillCardData =
        battleMode === 'pvm' && activeMonster
          ? pickMonsterExclusiveSkill(
              activeMonster,
              Math.random,
              oppSkillCounterRef.current
            )
          : (() => {
              const oppTemplate =
                OPPONENT_SKILL_POOL[
                  Math.floor(Math.random() * OPPONENT_SKILL_POOL.length)
                ];
              return {
                ...oppTemplate,
                id: `opp-skill-${Date.now()}-${oppSkillCounterRef.current}`,
              };
            })();

      setOpponentAction(aiChoice);
      setOpponentZoneSkill(roundOppSkill);
      setOpponent((prev) => ({
        ...prev,
        handCount: Math.max(0, prev.handCount - 1),
      }));
      setOpponentLockedIn(true);

      // Brief beat showing 'OPPONENT LOCKED IN' + glowing red border before clash begins
      scheduleTimeout(() => {
        setOpponentLockedIn(false);

        // PHASE 3: RESOLVING with 0.3s Time Dilation hang before violent slam
        setTurn('RESOLVING');
        setIsTimeDilation(true);

        scheduleTimeout(() => {
          setIsTimeDilation(false);
        }, 300);

        // Impact beat right as Time Dilation releases into full-speed slam
        scheduleTimeout(() => {
          setIsChromaticAberration(true);
          scheduleTimeout(() => setIsChromaticAberration(false), 200);

          setIsShaking(true);
          setIsClashFlash(true);
          scheduleTimeout(() => setIsShaking(false), 380);
          scheduleTimeout(() => setIsClashFlash(false), 260);

          const pAtkBonus =
            roundPlayerSkill?.type === 'attack'
              ? (roundPlayerSkill.bonusDamage ?? 5)
              : roundPlayerSkill?.type === 'utility'
                ? (roundPlayerSkill.bonusDamage ?? 4)
                : 0;
          const pGuardBonus =
            roundPlayerSkill?.type === 'guard'
              ? (roundPlayerSkill.bonusBlock ?? 6)
              : 0;

          const oAtkBonus =
            roundOppSkill.type === 'attack'
              ? (roundOppSkill.bonusDamage ?? 5)
              : roundOppSkill.type === 'utility'
                ? (roundOppSkill.bonusDamage ?? 4)
                : 0;
          const oGuardBonus =
            roundOppSkill.type === 'guard'
              ? (roundOppSkill.bonusBlock ?? 6)
              : 0;

          const basePlayerDmg = Math.max(
            8,
            Math.round(
              player.character.stats.str * 0.24 -
                opponent.character.stats.vit * 0.06
            ) + pAtkBonus
          );
          const baseOpponentDmg = Math.max(
            8,
            Math.round(
              opponent.character.stats.agi * 0.24 -
                player.character.stats.vit * 0.06
            ) + oAtkBonus
          );

          let dmgToOpponent = 0;
          let dmgToPlayer = 0;
          let isCritHit = false;

          if (playerAction === 'ATTACK' && aiChoice === 'ATTACK') {
            const critRoll =
              roundPlayerSkill?.type === 'attack'
                ? Math.random() < 0.65
                : Math.random() < 0.42;
            isCritHit = critRoll;
            dmgToOpponent = critRoll
              ? Math.round(basePlayerDmg * 1.5)
              : basePlayerDmg;
            dmgToPlayer = baseOpponentDmg;
          } else if (playerAction === 'ATTACK' && aiChoice === 'GUARD') {
            dmgToOpponent = Math.max(
              0,
              Math.floor(basePlayerDmg / 2) - (oGuardBonus + 4)
            );
          } else if (playerAction === 'GUARD' && aiChoice === 'ATTACK') {
            dmgToPlayer = Math.max(
              0,
              Math.floor(baseOpponentDmg / 2) - (pGuardBonus + 5)
            );
          }

          const oppCenter = getArenaRelativeCenter(
            opponentCardBoxRef.current,
            202,
            205
          );
          const playerCenter = getArenaRelativeCenter(
            playerCardBoxRef.current,
            202,
            510
          );

          // Critical Hit VFX: SVG Shockwave + Canvas Red Shards + 1-Frame Crimson Flash
          if (isCritHit && dmgToOpponent > 0) {
            const shockId = Date.now();
            setCritShockwaveId(shockId);
            scheduleTimeout(() => setCritShockwaveId(null), 620);

            setIsCritCrimsonFlash(true);
            scheduleTimeout(() => setIsCritCrimsonFlash(false), 65);

            vfxCanvasRef.current?.spawnCritDebris(oppCenter.x, oppCenter.y);
          }

          // Full Block VFX: Hexagonal Shield Flare + Bouncing White & Cyan Sparks
          if (playerAction === 'GUARD' && aiChoice === 'ATTACK') {
            setShieldImpactId(Date.now());
            scheduleTimeout(() => setShieldImpactId(null), 500);
            vfxCanvasRef.current?.spawnShieldSparks(
              playerCenter.x,
              playerCenter.y,
              60
            );
          }
          if (aiChoice === 'GUARD' && playerAction === 'ATTACK') {
            setShieldImpactId(Date.now() + 1);
            scheduleTimeout(() => setShieldImpactId(null), 500);
            vfxCanvasRef.current?.spawnShieldSparks(oppCenter.x, oppCenter.y, 60);
          }

          resolvedOppVit = Math.max(0, currentOppVit - dmgToOpponent);
          resolvedPlayerVit = Math.max(0, currentPlayerVit - dmgToPlayer);

          setOpponent((prev) => ({
            ...prev,
            character: { ...prev.character, currentVit: resolvedOppVit },
          }));
          setPlayer((prev) => ({
            ...prev,
            character: { ...prev.character, currentVit: resolvedPlayerVit },
          }));

          const stamp = Date.now();
          setOpponentPop({
            id: stamp + 1,
            text:
              dmgToOpponent > 0
                ? isCritHit
                  ? `CRIT -${dmgToOpponent}`
                  : `-${dmgToOpponent}`
                : 'FULL BLOCK',
            tone: dmgToOpponent > 0 ? 'damage' : 'block',
          });
          setPlayerPop({
            id: stamp + 2,
            text: dmgToPlayer > 0 ? `-${dmgToPlayer}` : 'FULL BLOCK',
            tone: dmgToPlayer > 0 ? 'damage' : 'block',
          });

          scheduleTimeout(() => {
            setOpponentPop(null);
            setPlayerPop(null);
          }, 1200);
        }, 390);

        // PHASE 4: RESET + GRAVEYARD DISINTEGRATION after 1.75s clash window
        scheduleTimeout(() => {
          setTurn('RESET');

          // Animate played player Skill Card disintegrating into ash -> Graveyard pile
          if (roundPlayerSkill) {
            setPlayerZoneSkill(null);
            setGraveyardFlyingSkill(roundPlayerSkill);

            scheduleTimeout(() => {
              setGraveyardFlyingSkill(null);
              setPlayerGraveyard((prev) => [...prev, roundPlayerSkill]);
              setPlayer((prev) => ({
                ...prev,
                graveyardCount: prev.graveyardCount + 1,
              }));
              setGraveyardPulse(true);
              scheduleTimeout(() => setGraveyardPulse(false), 380);
            }, 560);
          }

          setOpponentZoneSkill(null);
          setOpponent((prev) => ({
            ...prev,
            graveyardCount: prev.graveyardCount + 1,
            deckCount: Math.max(0, prev.deckCount - 1),
            handCount: 3,
          }));

          const settleMs = roundPlayerSkill ? 620 : 280;

          scheduleTimeout(() => {
            setPlayerAction(null);
            setOpponentAction(null);

            if (resolvedOppVit <= 0 || resolvedPlayerVit <= 0) {
              const didWin = resolvedOppVit <= 0;
              setTurn('PLAYER_TURN');
              const hadScenarioTrigger = triggeredScenarioIds.length > 0;

              let xpEarned = didWin ? 120 : 40;
              let coinsEarned = didWin ? 300 : 80;
              let taxDeducted = Math.floor(coinsEarned * 0.05);
              let netCoins = coinsEarned - taxDeducted;

              if (battleMode === 'pvm' && activeMonster) {
                const pvmReward = getMonsterVictoryRewards(
                  activeMonster,
                  didWin,
                  hadScenarioTrigger
                );
                coinsEarned = pvmReward.grossCoins;
                taxDeducted = pvmReward.taxDeducted;
                netCoins = pvmReward.netCoins;
                xpEarned = pvmReward.xpAwarded;

                if (didWin) {
                  setPvmVictories((prev) => prev + 1);
                  const droppedSkill = rollMonsterSkillDrop({
                    monster: activeMonster,
                    ownedCardNames: inventoryCards.map((c) => c.name),
                    scenarioTriggered: hadScenarioTrigger,
                  });
                  if (droppedSkill) {
                    setMonsterDropCard(droppedSkill);
                    setUnlockedMonsterSkills((prev) => [droppedSkill, ...prev]);
                    setInventoryCards((prev) => [droppedSkill, ...prev]);
                    setActiveDeckIds((prev) =>
                      prev.includes(droppedSkill.id) ? prev : [...prev, droppedSkill.id]
                    );
                  }
                }
              }

              setBattleRewards({
                player: playerProfile,
                grossCoins: coinsEarned,
                taxDeducted,
                netCoins,
                xpAwarded: xpEarned,
                leveledUp: false,
              });

              if (hasSessionToken() && battleMode === 'pvp') {
                reportBattleResult({
                  winnerId: didWin ? playerProfile.id : opponent.character.id,
                  loserId: didWin ? opponent.character.id : playerProfile.id,
                  xpEarned,
                  coinsEarned,
                })
                  .then((res) => {
                    if (res?.player) {
                      setPlayerProfile((prev) =>
                        normalizePlayerProfile(res.player, prev)
                      );
                    }
                    setBattleRewards(res);
                  })
                  .catch((err) => {
                    console.error('Failed to persist battle result:', err);
                  });
              } else {
                setPlayerProfile((prev) => {
                  const safePrev = normalizePlayerProfile(prev);
                  const totalXp = safePrev.xp + xpEarned;
                  return {
                    ...safePrev,
                    coins: safePrev.coins + netCoins,
                    xp: totalXp % 500,
                    level: safePrev.level + Math.floor(totalXp / 500),
                    wins: safePrev.wins + (didWin ? 1 : 0),
                    losses: safePrev.losses + (didWin ? 0 : 1),
                  };
                });
              }

              scheduleTimeout(() => {
                setMatchResult(didWin ? 'VICTORY' : 'DEFEAT');
              }, 750);
            } else {
              const nextTurnNumber = turnNumber + 1;
              setTurnNumber(nextTurnNumber);

              const nextScenario = evaluateHiddenScenarioTrigger({
                turnNumber: nextTurnNumber,
                playerHpPct: Math.round(
                  (resolvedPlayerVit / player.character.maxVit) * 100
                ),
                opponentHpPct: Math.round(
                  (resolvedOppVit / opponent.character.maxVit) * 100
                ),
                triggeredScenarioIds,
                isMonsterBattle: battleMode === 'pvm',
              });

              if (nextScenario) {
                setActiveArena(nextScenario);
                setTriggeredScenarioIds((prev) => [...prev, nextScenario.id]);
                setScenarioTriggerBanner(nextScenario);
                setIsClashFlash(true);
                scheduleTimeout(() => setIsClashFlash(false), 320);
                scheduleTimeout(() => setScenarioTriggerBanner(null), 3200);
              }

              // Start next turn with Draw Phase if cards remain in Deck
              setTurn(playerDeckRef.current.length > 0 ? 'DRAW_PHASE' : 'PLAYER_TURN');
            }
          }, settleMs);
        }, 1750);
      }, 650);
    }, 1500);
  };

  const startArenaBattle = (
    mode: BattleMode,
    monsterOverride?: MonsterDefinition | null
  ) => {
    clearAllTimers();
    oppSkillCounterRef.current = 0;

    const equipped = inventoryCards.filter((c) => activeDeckIds.includes(c.id));
    const basePool = equipped.length >= 6 ? equipped : [...equipped, ...STARTER_INVENTORY];
    const shuffled = shuffleCards(basePool);
    const openingHand = shuffled.slice(0, 2);
    const remainingDeck = shuffled.slice(2);

    const activeContender = resolveActiveCharacter({
      activeCharacterId,
      ownedIds: ownedCharacterIds,
      customCharacters,
      profileLevel: playerProfile.level,
    });

    const chosenMonster =
      mode === 'pvm' ? (monsterOverride ?? rollMonsterEncounter()) : null;
    const matchedOpponent = chosenMonster
      ? createMonsterFighterCharacter(chosenMonster)
      : pickArenaOpponent(activeContender);
    const initialBackdrop = chosenMonster
      ? getMonsterBadOmenArena(chosenMonster)
      : DEFAULT_PVP_ARENA;

    playerDeckRef.current = remainingDeck;
    setBattleMode(mode);
    setActiveMonster(chosenMonster);
    setActiveArena(initialBackdrop);
    setTurnNumber(1);
    setTriggeredScenarioIds([]);
    setScenarioTriggerBanner(null);
    setMonsterDropCard(null);

    setPlayerDeck(remainingDeck);
    setPlayerGraveyard([]);
    setOpponent({
      ...INITIAL_OPPONENT,
      character: matchedOpponent,
    });
    setPlayer({
      ...INITIAL_PLAYER,
      character: activeContender,
      handCount: openingHand.length,
      deckCount: remainingDeck.length,
      graveyardCount: 0,
    });
    setHand(openingHand);
    setTurn(remainingDeck.length > 0 ? 'DRAW_PHASE' : 'PLAYER_TURN');
    setPlayerAction(null);
    setOpponentAction(null);
    setOpponentLockedIn(false);
    setPlayerZoneSkill(null);
    setOpponentZoneSkill(null);
    setIsDrawingCard(false);
    setGraveyardFlyingSkill(null);
    setGraveyardPulse(false);
    setPlayerPop(null);
    setOpponentPop(null);
    setIsShaking(false);
    setIsClashFlash(false);
    setIsTimeDilation(false);
    setIsChromaticAberration(false);
    setIsCritCrimsonFlash(false);
    setCritShockwaveId(null);
    setShieldImpactId(null);
    setIsSkillWarpActive(false);
    resetHover();
    setBattleRewards(null);
    setMatchResult(null);
  };

  const handlePlayAgain = () => {
    if (battleMode === 'pvm') {
      const nextMonster = activeMonster ?? rollMonsterEncounter();
      startArenaBattle('pvm', nextMonster);
    } else {
      startArenaBattle('pvp', null);
    }
  };

  const oppHpHidden =
    shouldHideMonsterInfo(opponent.character) && opponent.character.currentVit > 0;
  const oppHpPct = Math.round(
    (opponent.character.currentVit / opponent.character.maxVit) * 100
  );
  const playerHpPct = Math.round(
    (player.character.currentVit / player.character.maxVit) * 100
  );

  const oppDefeated = opponent.character.currentVit <= 0;
  const playerDefeated = player.character.currentVit <= 0;

  const getFanLayout = (idx: number, total: number) => {
    if (total <= 1) return { angle: 0, offsetY: 0, zIndex: 20 };
    const center = (total - 1) / 2;
    const dist = idx - center;
    const angle = dist * (total > 3 ? 6 : 8);
    const offsetY = Math.round(Math.abs(dist) * 4);
    const zIndex = 10 + Math.round(10 - Math.abs(dist));
    return { angle, offsetY, zIndex };
  };

  const turnBadgeText =
    turn === 'DRAW_PHASE'
      ? 'DRAW PHASE'
      : turn === 'PLAYER_TURN'
        ? 'YOUR TURN'
        : turn === 'OPPONENT_THINKING'
          ? opponentLockedIn
            ? 'LOCKED IN'
            : 'THINKING'
          : turn === 'RESOLVING'
            ? 'CLASH!'
            : 'RESET';

  const handleFindMatch = () => {
    setShowSystemWindow(true);
  };

  const handleOpenPvmHunt = () => {
    setPvmOmenMonster(rollMonsterEncounter());
    setShowPvmModal(true);
  };

  const handleRerollPvmOmen = () => {
    setPvmOmenMonster((prev) => {
      let candidate = rollMonsterEncounter();
      for (let i = 0; i < 4 && candidate.id === prev.id; i += 1) {
        candidate = rollMonsterEncounter();
      }
      return candidate;
    });
  };

  const handleStartPvmBattle = (monster: MonsterDefinition) => {
    setShowPvmModal(false);
    startArenaBattle('pvm', monster);
    setScreen('arena');
  };

  const handleAcceptScenario = () => {
    setShowSystemWindow(false);
    startArenaBattle('pvp', null);
    setScreen('arena');
  };

  const handleReturnToDashboard = () => {
    clearAllTimers();
    setShowSystemWindow(false);
    setIsDrawingCard(false);
    setGraveyardFlyingSkill(null);
    setIsTimeDilation(false);
    setIsChromaticAberration(false);
    setIsCritCrimsonFlash(false);
    setCritShockwaveId(null);
    setShieldImpactId(null);
    setIsSkillWarpActive(false);
    setScreen('dashboard');
  };

  if (screen === 'dashboard') {
    const safeProfile = normalizePlayerProfile(playerProfile);
    const totalMatches = safeProfile.wins + safeProfile.losses;
    const computedWinRate =
      totalMatches > 0
        ? Math.round((safeProfile.wins / totalMatches) * 100)
        : 0;

    const contenderCharacter = resolveActiveCharacter({
      activeCharacterId,
      ownedIds: ownedCharacterIds,
      customCharacters,
      profileLevel: safeProfile.level,
    });
    const allOwnedCharacters = getAllOwnedCharacters({
      ownedIds: ownedCharacterIds,
      customCharacters,
    });

    return (
      <>
        <Dashboard
          character={contenderCharacter}
          ownedCharacterIds={ownedCharacterIds}
          customCharacters={customCharacters}
          allOwnedCharacters={allOwnedCharacters}
          username={safeProfile.username}
          coins={safeProfile.coins}
          xp={safeProfile.xp}
          wins={safeProfile.wins}
          losses={safeProfile.losses}
          winRate={computedWinRate}
          inventoryCards={inventoryCards}
          activeDeckIds={activeDeckIds}
          marketListings={marketListings}
          isLoadingListings={isLoadingListings}
          buyingListingId={buyingListingId}
          marketNotice={marketNotice}
          isAuthenticating={isAuthenticating}
          backendNotice={backendNotice}
          onRefreshListings={refreshMarketListings}
          onBuyListing={handleBuyListing}
          onToggleDeckCard={handleToggleDeckCard}
          onOpenPack={handleOpenPack}
          onPurchaseCharacter={handlePurchaseCharacter}
          onEquipCharacter={handleEquipCharacter}
          onCreateCustomCharacter={handleCreateCustomCharacter}
          onFindMatch={handleFindMatch}
          onHuntMonster={handleOpenPvmHunt}
        />

        <AnimatePresence>
          {showSystemWindow && (
            <OrvSystemWindow
              onAccept={handleAcceptScenario}
              onClose={() => setShowSystemWindow(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPvmModal && (
            <PvmEncounterModal
              encounterMonster={pvmOmenMonster}
              pvmVictories={pvmVictories}
              onRerollOmen={handleRerollPvmOmen}
              onStartPvmBattle={handleStartPvmBattle}
              onClose={() => setShowPvmModal(false)}
            />
          )}
        </AnimatePresence>
      </>
    );
  }

  const isBattleCameraActive =
    turn === 'OPPONENT_THINKING' || turn === 'RESOLVING';
  const showPlayerHexShield =
    playerAction === 'GUARD' &&
    (turn === 'OPPONENT_THINKING' || turn === 'RESOLVING');
  const showOpponentHexShield =
    opponentAction === 'GUARD' && turn === 'RESOLVING';

  return (
    <div
      style={{ perspective: '1200px' }}
      className="font-ios min-h-screen bg-black text-white flex items-center justify-center sm:py-3 overflow-hidden"
    >
      {/* Hidden SVG Chromatic Aberration Filter (feColorMatrix + feOffset RGB Split) */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter
            id="arena-chromatic-aberration"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redOnly"
            />
            <feOffset in="redOnly" dx="-7" dy="-2" result="redShifted" />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenOnly"
            />
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueOnly"
            />
            <feOffset in="blueOnly" dx="7" dy="2" result="blueShifted" />
            <feBlend in="redShifted" in2="greenOnly" mode="screen" result="rgBlend" />
            <feBlend in="rgBlend" in2="blueShifted" mode="screen" />
          </filter>
        </defs>
      </svg>

      {/* Pure Black Arena Pit with Chromatic Aberration, Camera Zoom/Tilt & Impact Shake */}
      <motion.div
        ref={arenaPitRef}
        animate={{
          scale: isBattleCameraActive ? 1.1 : 1,
          rotateX: isBattleCameraActive ? 5 : 0,
          rotateZ: isBattleCameraActive ? -2 : 0,
          x: isShaking ? [-10, 10, -10, 10, 0] : 0,
          y: isShaking ? [3, -4, 3, -3, 0] : 0,
        }}
        transition={{
          scale: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          rotateX: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          rotateZ: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          x: { duration: 0.36, ease: 'easeOut' },
          y: { duration: 0.36, ease: 'easeOut' },
        }}
        className="w-full max-w-[404px] min-h-screen sm:min-h-[844px] sm:rounded-[32px] sm:border sm:border-white/15 bg-black flex flex-col justify-between px-3.5 pt-2.5 pb-2 relative overflow-hidden will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          filter: isChromaticAberration
            ? 'url(#arena-chromatic-aberration)'
            : undefined,
          boxShadow:
            'inset 0 0 80px rgba(0, 0, 0, 0.92), 0 30px 80px rgba(0, 0, 0, 0.95)',
        }}
      >
        {/* Dynamic 10-Stage Arena Backdrop (Default, 5 PVM Bad Omens, 5 Hidden Scenario Auto-Shifts) */}
        <ArenaBackdropLayer arena={activeArena} />

        {/* Dynamic Mid-Battle Scenario Trigger / Arena Environment Alert */}
        <AnimatePresence>
          {scenarioTriggerBanner && (
            <motion.div
              key={`scenario-banner-${scenarioTriggerBanner.id}`}
              initial={{ opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute top-[32%] inset-x-4 z-[92] rounded-2xl bg-black/90 backdrop-blur-xl border-2 border-red-400/80 px-3.5 py-2 text-center shadow-[0_0_32px_rgba(239,68,68,0.55)]"
            >
              <span className="block font-mono text-[9px] font-black uppercase tracking-[0.24em] text-red-300">
                {scenarioTriggerBanner.scenarioCode ?? 'HIDDEN SCENARIO TRIGGERED'}
              </span>
              <span className="mt-0.5 block font-crest text-base font-extrabold uppercase tracking-[0.14em] text-white">
                {scenarioTriggerBanner.name}
              </span>
              <span className="mt-0.5 block text-[10px] text-white/75">
                {scenarioTriggerBanner.subtitle}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 60FPS HTML5 Canvas VFX Layer (Crit Red Shards + Block Sparks) */}
        <ArenaVfxCanvas ref={vfxCanvasRef} />

        {/* Skill Activation Lens Distortion Overlay (0.5s Backdrop Warp on Arena BG) */}
        <AnimatePresence>
          {isSkillWarpActive && (
            <motion.div
              key="skill-lens-warp"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: [0, 1, 0.85, 0], scale: [1.06, 1.01, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 z-[12]"
              style={{
                backdropFilter: 'blur(2px) brightness(1.2)',
                WebkitBackdropFilter: 'blur(2px) brightness(1.2)',
                background:
                  'radial-gradient(circle at 50% 52%, rgba(34,211,238,0.16) 0%, transparent 64%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Dramatic Pulsing Vignette (Intensifies During Clash) */}
        <motion.div
          aria-hidden="true"
          animate={
            isBattleCameraActive
              ? { opacity: [0.75, 1, 0.78] }
              : { opacity: 0.65 }
          }
          transition={
            isBattleCameraActive
              ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.5 }
          }
          className="pointer-events-none absolute inset-0 z-[70]"
          style={{
            background: isBattleCameraActive
              ? 'radial-gradient(circle at 50% 48%, transparent 28%, rgba(0,0,0,0.72) 68%, rgba(0,0,0,0.96) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.58) 58%, rgba(0,0,0,0.88) 100%)',
          }}
        />

        {/* Clash Impact Light Flash */}
        <AnimatePresence>
          {isClashFlash && (
            <motion.div
              key="clash-impact-flash"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-[85]"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(248,113,113,0.55) 42%, transparent 80%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Critical Hit 1-Frame Deep Crimson Screen Flash */}
        <AnimatePresence>
          {isCritCrimsonFlash && (
            <motion.div
              key="crit-crimson-flash"
              aria-hidden="true"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.04, ease: 'linear' }}
              className="pointer-events-none absolute inset-0 z-[89] bg-red-600/30"
            />
          )}
        </AnimatePresence>

        {/* 1. OPPONENT AREA (TOP) */}
        <section
          aria-label="Opponent Area"
          className="relative z-10 flex flex-col items-center"
        >
          {/* Opponent Name, Active Arena Stage & HP Bar */}
          <div className="w-full px-1 mb-1.5">
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/65 truncate">
                {activeArena.name}
              </span>
              {activeMonster && (
                <span className="font-mono text-[9px] font-black uppercase tracking-wider text-rose-300 shrink-0">
                  PVM · {activeMonster.tier}
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-crest text-sm font-extrabold uppercase tracking-[0.08em] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] truncate">
                {opponent.character.name}
              </span>
              <span className="font-crest italic text-xs font-extrabold tabular-nums text-sky-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] shrink-0">
                {oppHpHidden
                  ? '?? / ?? HP'
                  : `${opponent.character.currentVit}/${opponent.character.maxVit} HP`}
              </span>
            </div>

            <div className="w-full h-2.5 bg-black/80 border border-white/25 rounded-full overflow-hidden shadow-md">
              {oppHpHidden ? (
                <motion.div
                  animate={{ opacity: [0.55, 1, 0.55] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-purple-600 via-rose-500 to-amber-400 shadow-[0_0_12px_rgba(244,63,94,0.65)]"
                />
              ) : (
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-600 to-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.6)] transition-all duration-300"
                  style={{ width: `${oppHpPct}%` }}
                />
              )}
            </div>
          </div>

          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            {/* Turn Phase Indicator & Back to Dashboard */}
            <div className="pt-1 flex flex-col items-start gap-1.5">
              <button
                type="button"
                onClick={handleReturnToDashboard}
                className="bg-white/10 backdrop-blur-md border border-white/25 hover:border-white/50 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white inline-flex items-center gap-1 shadow-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                Hub
              </button>
              <div className="bg-black/75 backdrop-blur-md border border-white/20 rounded-xl px-2.5 py-1.5 shadow-lg">
                <span className="block font-crest text-[9px] font-bold tracking-[0.14em] uppercase text-zinc-400 leading-none">
                  PHASE
                </span>
                <span className="mt-0.5 block font-crest text-xs font-extrabold tracking-wider uppercase text-white leading-none">
                  {turnBadgeText}
                </span>
                {opponentAction && (
                  <span className="mt-1 block font-crest text-[11px] font-extrabold uppercase tracking-wider text-red-400 leading-none">
                    AI: {opponentAction}
                  </span>
                )}
              </div>
            </div>

            {/* Opponent Character Card with Time Dilation Hang, Slam, Crit Shockwave & Hex Shield */}
            <motion.div
              ref={opponentCardBoxRef}
              animate={{
                y:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 44
                      : 84
                    : 0,
                scale:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 1.07
                      : 1.05
                    : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className={`relative w-[124px] sm:w-[132px] z-30 rounded-xl transition-shadow duration-150 ${
                opponentLockedIn
                  ? 'ring-2 ring-red-500 shadow-[0_0_32px_rgba(239,68,68,0.95)]'
                  : ''
              }`}
            >
              <CharacterCard
                character={opponent.character}
                stats={opponent.character.stats}
                isDefeated={oppDefeated}
              />

              {/* Critical Hit Rapidly Expanding White SVG Shockwave Circle (Scale 0 -> 5) */}
              <AnimatePresence>
                {critShockwaveId !== null && (
                  <motion.svg
                    key={critShockwaveId}
                    viewBox="0 0 120 120"
                    aria-hidden="true"
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: 5, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 z-50 overflow-visible"
                  >
                    <circle
                      cx="60"
                      cy="60"
                      r="36"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="5"
                      style={{
                        filter:
                          'drop-shadow(0 0 14px rgba(255,255,255,0.95)) drop-shadow(0 0 24px rgba(239,68,68,0.8))',
                      }}
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="26"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.7)"
                      strokeWidth="2"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              {/* Opponent Glowing Blue Hexagonal Shield Overlay */}
              <AnimatePresence>
                {showOpponentHexShield && (
                  <motion.svg
                    key="opp-hex-shield"
                    viewBox="0 0 140 180"
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    transition={{ duration: 0.22 }}
                    className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] z-40"
                    style={{
                      filter: 'drop-shadow(0 0 18px rgba(56, 189, 248, 0.85))',
                    }}
                  >
                    <polygon
                      points="70,8 130,44 130,136 70,172 10,136 10,44"
                      fill="rgba(56, 189, 248, 0.18)"
                      stroke="#38bdf8"
                      strokeWidth="3"
                    />
                    <polygon
                      points="70,20 118,50 118,130 70,160 22,130 22,50"
                      fill="none"
                      stroke="#bae6fd"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {opponentPop && (
                  <motion.div
                    key={opponentPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: -40,
                      scale: [0.85, 1.3, 1],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      opponentPop.tone === 'damage'
                        ? 'text-red-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {opponentPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Top Right: Opponent Hand (Card Backs) + Deck Count */}
            <div className="flex flex-col items-end gap-1.5 pt-1">
              <div
                className="flex items-center -space-x-3"
                aria-label={`Opponent hand: ${opponent.handCount} cards`}
              >
                {Array.from({ length: opponent.handCount }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-7 h-11 rounded-md border border-red-700/80 overflow-hidden"
                    style={{
                      backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      transform: `rotate(${(idx - 1) * 8}deg)`,
                      filter: 'drop-shadow(0 0 8px rgba(220, 38, 38, 0.75))',
                    }}
                  />
                ))}
              </div>

              <div className="bg-black/75 border border-white/20 px-2.5 py-0.5 rounded-full shadow-lg flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-red-400" aria-hidden="true" />
                <span className="font-crest italic text-xs font-extrabold tabular-nums text-white">
                  {opponent.deckCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Inline Turn Status Indicator (Auto Draw Phase Floating Text) */}
        <div className="relative z-40 h-6 flex items-center justify-center my-0.5">
          <AnimatePresence mode="wait">
            {turn === 'DRAW_PHASE' && (
              <motion.div
                key="draw-phase-banner"
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-none inline-flex items-center gap-1.5 font-crest text-sm font-extrabold tracking-[0.26em] uppercase text-cyan-200 drop-shadow-[0_0_16px_rgba(34,211,238,0.9)]"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                DRAW PHASE
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && !opponentLockedIn && (
              <motion.div
                key="thinking-banner"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="bg-black/80 border border-red-600/70 px-3 py-0.5 rounded-md font-crest text-xs font-extrabold tracking-[0.16em] uppercase text-red-300"
              >
                OPPONENT IS THINKING...
              </motion.div>
            )}
            {turn === 'OPPONENT_THINKING' && opponentLockedIn && (
              <motion.div
                key="locked-banner"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="bg-red-700 border border-red-300 px-3 py-0.5 rounded-md font-crest text-xs font-extrabold tracking-[0.18em] uppercase text-white shadow-[0_0_20px_rgba(239,68,68,0.85)]"
              >
                OPPONENT LOCKED IN
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. TWO CARVED METALLIC SKILL SLOTS WITH GLOWING RUNE TEXTURE */}
        <section
          aria-label="Center Skill Drop Zones"
          className="relative z-20 flex flex-col items-center justify-center gap-2.5 my-1"
        >
          {/* TOP SLOT: OPPONENT CARVED SKILL SLOT */}
          <div
            className={`relative w-[184px] h-[78px] rounded-xl border-2 flex items-center justify-center text-center overflow-hidden transition-all duration-150 ${
              opponentZoneSkill
                ? 'border-red-400/90 bg-gradient-to-b from-red-950/75 via-black/95 to-zinc-950'
                : 'border-red-900/75 bg-gradient-to-b from-zinc-900/80 via-black/95 to-zinc-950'
            }`}
            style={{
              boxShadow: opponentZoneSkill
                ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 18px rgba(220, 38, 38, 0.45), 0 8px 22px rgba(0, 0, 0, 0.9)'
                : 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 2px 6px rgba(0, 0, 0, 0.95), 0 1px 0 rgba(255, 255, 255, 0.14)',
            }}
          >
            {/* Carved Glowing Crimson Rune Texture */}
            <svg
              viewBox="0 0 184 78"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
            >
              <rect
                x="6"
                y="6"
                width="172"
                height="66"
                rx="8"
                fill="none"
                stroke="#dc2626"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                cx="92"
                cy="39"
                r="24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <polygon
                points="92,15 113,39 92,63 71,39"
                fill="none"
                stroke="#f87171"
                strokeWidth="1"
                strokeOpacity="0.55"
              />
            </svg>

            <AnimatePresence mode="wait">
              {opponentZoneSkill ? (
                <motion.div
                  key={opponentZoneSkill.id}
                  initial={{ scale: 0.72, opacity: 0, y: -22 }}
                  animate={{ scale: 0.41, opacity: 1, y: 0 }}
                  exit={{ scale: 0.25, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  style={{
                    filter: 'drop-shadow(0 16px 20px rgba(0, 0, 0, 0.96))',
                  }}
                  className="relative z-10 pointer-events-none flex items-center justify-center"
                >
                  <SkillCard skill={opponentZoneSkill} />
                </motion.div>
              ) : (
                <motion.div
                  key="opp-zone-label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 px-2 pointer-events-none"
                >
                  <span className="block font-crest text-[11px] font-extrabold tracking-[0.16em] uppercase text-red-300/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    OPPONENT SKILL SLOT
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* BOTTOM SLOT: PLAYER CARVED SKILL SLOT (Tap-to-Return + Rotating SVG Rune Circle) */}
          <div
            ref={playerDropZoneRef}
            role={playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult ? 'button' : undefined}
            tabIndex={playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult ? 0 : undefined}
            aria-label={
              playerZoneSkill
                ? `${playerZoneSkill.name} equipped in skill slot. Tap to return to hand.`
                : 'Your Skill Slot'
            }
            onClick={() => {
              if (playerZoneSkill && turn === 'PLAYER_TURN' && !matchResult) {
                handleUnequipSkillToHand();
              }
            }}
            onKeyDown={(e) => {
              if (
                (e.key === 'Enter' || e.key === ' ') &&
                playerZoneSkill &&
                turn === 'PLAYER_TURN' &&
                !matchResult
              ) {
                e.preventDefault();
                handleUnequipSkillToHand();
              }
            }}
            className={`relative w-[184px] h-[78px] rounded-xl border-2 flex items-center justify-center text-center overflow-hidden transition-all duration-150 ${
              isHoveringPlayerZone
                ? 'border-cyan-300 bg-gradient-to-b from-cyan-950/75 via-black/95 to-zinc-950 scale-105'
                : isDraggingSkill
                  ? 'border-cyan-400/90 bg-gradient-to-b from-cyan-950/55 via-black/95 to-zinc-950 scale-[1.02]'
                  : playerZoneSkill
                    ? 'border-cyan-300/95 bg-gradient-to-b from-cyan-950/75 via-black/95 to-zinc-950 cursor-pointer'
                    : 'border-zinc-500/75 bg-gradient-to-b from-zinc-800/45 via-black/95 to-zinc-950'
            }`}
            style={{
              boxShadow: isHoveringPlayerZone
                ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 22px rgba(34, 211, 238, 0.55), 0 0 24px rgba(34, 211, 238, 0.55)'
                : playerZoneSkill
                  ? 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 0 24px rgba(34, 211, 238, 0.5), 0 0 20px rgba(34, 211, 238, 0.4)'
                  : 'inset 0 0 30px rgba(0, 0, 0, 0.9), inset 0 2px 6px rgba(0, 0, 0, 0.95), 0 1px 0 rgba(255, 255, 255, 0.16)',
            }}
          >
            {/* Carved Glowing Cyan Rune Texture */}
            <svg
              viewBox="0 0 184 78"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            >
              <rect
                x="6"
                y="6"
                width="172"
                height="66"
                rx="8"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                cx="92"
                cy="39"
                r="24"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <polygon
                points="92,15 113,39 92,63 71,39"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="1"
                strokeOpacity="0.6"
              />
            </svg>

            {/* Skill Activation: Rotating SVG Rune Circle Behind Equipped Card */}
            <AnimatePresence>
              {playerZoneSkill && (
                <motion.svg
                  key={`rune-circle-${playerZoneSkill.id}`}
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
                  animate={{ opacity: 0.95, scale: 1.05, rotate: 360 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{
                    opacity: { duration: 0.25 },
                    scale: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                    rotate: { duration: 7, repeat: Infinity, ease: 'linear' },
                  }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[72px] h-[72px] z-[5]"
                  style={{
                    filter: 'drop-shadow(0 0 12px rgba(34, 211, 238, 0.9))',
                  }}
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="1.6"
                    strokeDasharray="8 4 2 4"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="42"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="60,8 105,86 15,86"
                    fill="none"
                    stroke="#a5f3fc"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                  <polygon
                    points="60,112 15,34 105,34"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                  <circle cx="60" cy="6" r="2.4" fill="#ffffff" />
                  <circle cx="114" cy="60" r="2.4" fill="#ffffff" />
                  <circle cx="60" cy="114" r="2.4" fill="#ffffff" />
                  <circle cx="6" cy="60" r="2.4" fill="#ffffff" />
                </motion.svg>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {playerZoneSkill ? (
                <motion.div
                  key={playerZoneSkill.id}
                  initial={{ scale: 0.78, opacity: 0.6, y: 18 }}
                  animate={{ scale: 0.41, opacity: 1, y: 0 }}
                  exit={{ scale: 0.25, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  style={{
                    filter: 'drop-shadow(0 16px 20px rgba(0, 0, 0, 0.96))',
                  }}
                  className="relative z-10 pointer-events-none flex items-center justify-center"
                >
                  <SkillCard skill={playerZoneSkill} />
                </motion.div>
              ) : (
                <motion.div
                  key="player-zone-label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 px-2 pointer-events-none"
                >
                  <span className="block font-crest text-[11px] font-extrabold tracking-[0.16em] uppercase text-cyan-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                    YOUR SKILL SLOT
                  </span>
                  <span className="block text-[9px] font-medium text-cyan-100/75 leading-tight mt-0.5">
                    Tap or drag a Skill Card
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 3. PLAYER AREA (BOTTOM) */}
        <section
          aria-label="Player Area"
          className="relative z-20 flex flex-col items-center"
        >
          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            {/* Bottom Left: Player HP/Stats + Flat Graveyard Pile on the Table */}
            <div className="flex flex-col gap-1.5 pb-0.5 items-start">
              <div className="w-full bg-black/75 border border-red-900/60 rounded-xl p-1.5 shadow-lg">
                <div className="flex items-baseline justify-between gap-1 mb-1">
                  <span className="font-crest text-[10px] font-bold tracking-[0.12em] uppercase text-red-300">
                    HP
                  </span>
                  <span className="font-crest italic text-[11px] font-extrabold tabular-nums text-white">
                    {player.character.currentVit}/{player.character.maxVit}
                  </span>
                </div>
                <div className="w-full h-2 bg-zinc-900 border border-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-500 shadow-[0_0_10px_rgba(220,38,38,0.7)] transition-all duration-300"
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
              </div>

              <div className="w-full bg-black/75 border border-white/20 rounded-xl grid grid-cols-2 gap-1 px-1.5 py-1 text-[10px] tabular-nums shadow-lg">
                <div className="flex justify-between">
                  <span className="text-zinc-400 font-bold">STR</span>
                  <span className="text-white font-black italic">
                    {player.character.stats.str}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400 font-bold">AGI</span>
                  <span className="text-white font-black italic">
                    {player.character.stats.agi}
                  </span>
                </div>
              </div>

              {/* Flat Graveyard Pile Lying on Bottom-Left of Arena Table */}
              <div
                style={{ perspective: '500px' }}
                aria-label={`Graveyard: ${player.graveyardCount} cards`}
                className="flex items-center gap-2 pt-0.5"
              >
                <motion.div
                  animate={graveyardPulse ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{
                    transform: 'rotateX(60deg)',
                    transformStyle: 'preserve-3d',
                    boxShadow: graveyardPulse
                      ? '0 14px 24px rgba(239, 68, 68, 0.7), inset 0 0 14px rgba(239, 68, 68, 0.55)'
                      : '0 16px 24px rgba(0, 0, 0, 0.95), inset 0 0 12px rgba(0, 0, 0, 0.9)',
                  }}
                  className={`relative w-11 h-16 rounded-md border flex items-center justify-center overflow-hidden ${
                    graveyardPulse
                      ? 'border-red-400 bg-red-950/80'
                      : 'border-red-900/70 bg-zinc-950/90'
                  }`}
                >
                  {player.graveyardCount > 0 ? (
                    <div
                      className="absolute inset-0 opacity-75"
                      style={{
                        backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                  ) : null}
                  <Skull
                    className="relative z-10 w-4 h-4 text-red-400/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    aria-hidden="true"
                  />
                </motion.div>
                <div className="leading-tight">
                  <span className="block font-crest text-[9px] font-bold tracking-[0.14em] uppercase text-zinc-400">
                    GRAVE
                  </span>
                  <span className="block font-crest italic text-sm font-extrabold tabular-nums text-red-300">
                    {player.graveyardCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Center: Player Character Card (Time Dilation Hang + Slam + Blue Hex Shield) */}
            <motion.div
              ref={playerCardBoxRef}
              animate={{
                y:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? -44
                      : -84
                    : 0,
                scale:
                  turn === 'RESOLVING'
                    ? isTimeDilation
                      ? 1.07
                      : 1.05
                    : 1,
              }}
              transition={
                isTimeDilation
                  ? { type: 'spring', stiffness: 48, damping: 18, mass: 2.3 }
                  : { type: 'spring', stiffness: 520, damping: 20, mass: 0.78 }
              }
              className="relative w-[118px] sm:w-[126px] z-30"
            >
              <CharacterCard
                character={player.character}
                stats={player.character.stats}
                isDefeated={playerDefeated}
              />

              {/* Full Block: Glowing Blue Hexagonal Shield Overlay */}
              <AnimatePresence>
                {showPlayerHexShield && (
                  <motion.svg
                    key="player-hex-shield"
                    viewBox="0 0 140 180"
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.76 }}
                    animate={{
                      opacity: shieldImpactId ? [1, 0.85, 1] : 0.92,
                      scale: shieldImpactId ? [1.08, 0.98, 1] : 1,
                    }}
                    exit={{ opacity: 0, scale: 1.12 }}
                    transition={{ duration: 0.25 }}
                    className="pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-40"
                    style={{
                      filter:
                        'drop-shadow(0 0 20px rgba(56, 189, 248, 0.92)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.55))',
                    }}
                  >
                    <polygon
                      points="70,8 130,44 130,136 70,172 10,136 10,44"
                      fill="rgba(14, 165, 233, 0.22)"
                      stroke="#38bdf8"
                      strokeWidth="3.2"
                    />
                    <polygon
                      points="70,22 118,52 118,128 70,158 22,128 22,52"
                      fill="rgba(186, 230, 253, 0.1)"
                      stroke="#e0f2fe"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                    <line
                      x1="70"
                      y1="8"
                      x2="70"
                      y2="172"
                      stroke="rgba(186, 230, 253, 0.3)"
                      strokeWidth="1"
                    />
                    <line
                      x1="10"
                      y1="44"
                      x2="130"
                      y2="136"
                      stroke="rgba(186, 230, 253, 0.25)"
                      strokeWidth="1"
                    />
                    <line
                      x1="130"
                      y1="44"
                      x2="10"
                      y2="136"
                      stroke="rgba(186, 230, 253, 0.25)"
                      strokeWidth="1"
                    />
                  </motion.svg>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {playerPop && (
                  <motion.div
                    key={playerPop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: -40,
                      scale: [0.85, 1.3, 1],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeOut' }}
                    className={`pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-50 font-crest italic text-3xl font-extrabold tracking-wider whitespace-nowrap drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)] ${
                      playerPop.tone === 'damage'
                        ? 'text-red-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {playerPop.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Bottom Right: Flat Physical Deck Stack Lying on the Table */}
            <div className="flex flex-col items-end justify-end gap-1.5 pb-0.5 relative">
              {playerZoneSkill && (
                <div className="text-right font-crest text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 mb-1">
                  {playerZoneSkill.effect}
                </div>
              )}

              <div
                style={{ perspective: '500px' }}
                aria-label={`Deck: ${player.deckCount} cards`}
                className="flex items-center gap-2"
              >
                <div className="text-right leading-tight">
                  <span className="block font-crest text-[9px] font-bold tracking-[0.14em] uppercase text-zinc-400">
                    DECK
                  </span>
                  <span className="block font-crest italic text-sm font-extrabold tabular-nums text-sky-300">
                    {player.deckCount}
                  </span>
                </div>

                {/* Tilted 3D Deck Stack Lying Flat on the Ground */}
                <div
                  style={{
                    transform: 'rotateX(60deg)',
                    transformStyle: 'preserve-3d',
                    filter: 'drop-shadow(0 18px 22px rgba(0, 0, 0, 0.96))',
                  }}
                  className="relative w-12 h-16"
                >
                  {player.deckCount > 2 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 translate-y-[4px] rounded-md bg-zinc-900 border border-white/15"
                    />
                  )}
                  {player.deckCount > 1 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 translate-y-[2px] rounded-md bg-zinc-800 border border-white/20"
                    />
                  )}
                  <div
                    className={`relative w-full h-full rounded-md border overflow-hidden transition-all ${
                      turn === 'DRAW_PHASE' && player.deckCount > 0
                        ? 'border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.75)]'
                        : 'border-white/30'
                    }`}
                    style={
                      player.deckCount > 0
                        ? {
                            backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          }
                        : { backgroundColor: 'rgba(10, 10, 12, 0.9)' }
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons Below Player's Card: ATTACK, GUARD, LOCK IN */}
          <div className="w-full grid grid-cols-3 gap-2 mt-2 px-0.5">
            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => setPlayerAction('ATTACK')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border-2 font-crest text-sm font-extrabold tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'ATTACK'
                  ? 'bg-red-700 border-red-300 shadow-[0_0_20px_rgba(220,38,38,0.75)]'
                  : 'bg-black/80 border-red-700/80 hover:border-red-500'
              }`}
            >
              <Sword className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ATTACK
            </button>

            <button
              type="button"
              disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
              onClick={() => setPlayerAction('GUARD')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border-2 font-crest text-sm font-extrabold tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                playerAction === 'GUARD'
                  ? 'bg-sky-700 border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.65)]'
                  : 'bg-black/80 border-sky-600/80 hover:border-sky-400'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              GUARD
            </button>

            <button
              type="button"
              disabled={
                turn !== 'PLAYER_TURN' || !playerAction || Boolean(matchResult)
              }
              onClick={handleLockIn}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border-2 font-crest text-sm font-extrabold tracking-[0.1em] uppercase text-white inline-flex items-center justify-center gap-1.5 shadow-xl transition-all whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                turn === 'PLAYER_TURN' && playerAction
                  ? 'bg-amber-600 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.65)] hover:bg-amber-500'
                  : 'bg-black/75 border-white/25 text-zinc-400'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              LOCK IN
            </button>
          </div>
        </section>

        {/* FLYING CARD ANIMATIONS: ENERGY PULL DRAW TRAIL & ASH DISINTEGRATION GRAVEYARD */}
        <AnimatePresence>
          {isDrawingCard && (
            <motion.svg
              key="draw-energy-pull-trail"
              viewBox="0 0 404 844"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 w-full h-full z-[86]"
            >
              <motion.path
                d="M 332 560 Q 274 645 202 708"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="10"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.45 }}
                animate={{ pathLength: 1, opacity: [0.45, 0.65, 0] }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{ filter: 'blur(6px)' }}
              />
              <motion.path
                d="M 332 560 Q 274 645 202 708"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="3.2"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  filter: 'drop-shadow(0 0 12px rgba(34, 211, 238, 0.95))',
                }}
              />
            </motion.svg>
          )}

          {isDrawingCard && (
            <motion.div
              key="flying-draw-card"
              initial={{
                x: 122,
                y: 124,
                scaleX: 0.36,
                scaleY: 0.36,
                skewX: 0,
                rotate: 16,
                opacity: 0.95,
              }}
              animate={{
                x: 0,
                y: 248,
                scaleX: [0.36, 0.56, 0.95],
                scaleY: [0.36, 1.28, 0.95],
                skewX: [0, -12, 0],
                rotate: [16, 8, 0],
                opacity: 1,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90] w-[108px] h-[152px] rounded-xl border-2 border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.9)] overflow-hidden"
              style={{
                backgroundImage: `url(${DARK_CARD_BACK_URL})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
          )}

          {graveyardFlyingSkill && (
            <motion.div
              key={`grave-fly-${graveyardFlyingSkill.id}`}
              initial={{ x: 0, y: -10, scale: 0.44, rotate: 0, opacity: 1 }}
              animate={{ x: -124, y: 124, scale: 0.18, rotate: -26, opacity: 0.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.54, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[90]"
            >
              <div className="animate-graveyard-ash">
                <SkillCard skill={graveyardFlyingSkill} interactiveMode="showcase" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4. PLAYER'S HAND (Tap-to-Equip or Drag-to-Slot) */}
        <section
          aria-label="Player Hand"
          className="relative z-50 pt-1 pb-0.5 min-h-[172px] flex justify-center items-end pointer-events-none"
        >
          <div className="flex items-end justify-center -space-x-6 pointer-events-auto">
            {hand.map((skill, idx) => {
              const fan = getFanLayout(idx, hand.length);
              const isPopped = poppedSkillId === skill.id;
              return (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  disabled={turn !== 'PLAYER_TURN' || Boolean(matchResult)}
                  isPopped={isPopped}
                  onCardClick={() => equipSkillCard(skill)}
                  onPop={() => setPoppedSkillId(skill.id)}
                  onUnpop={() =>
                    setPoppedSkillId((prev) =>
                      prev === skill.id ? null : prev
                    )
                  }
                  onDragStartCard={() => setIsDraggingSkill(true)}
                  onDragMoveCard={(point) => {
                    updateHover(point);
                  }}
                  onDragEndCard={(point) => handleSkillDrop(skill, point)}
                  fanAngle={fan.angle}
                  fanOffsetY={fan.offsetY}
                  zIndex={fan.zIndex}
                />
              );
            })}
          </div>
        </section>

        {/* 5. MASSIVE GLOWING VICTORY / DEFEAT OVERLAY */}
        <AnimatePresence>
          {matchResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full max-w-[320px] rounded-2xl border-2 bg-[#0c070d] p-7 text-center shadow-2xl ${
                  matchResult === 'VICTORY'
                    ? 'border-sky-400 shadow-[0_0_60px_rgba(56,189,248,0.45)]'
                    : 'border-red-600 shadow-[0_0_60px_rgba(220,38,38,0.5)]'
                }`}
              >
                <h2
                  className={`font-crest italic text-6xl font-extrabold uppercase tracking-[0.16em] leading-none ${
                    matchResult === 'VICTORY'
                      ? 'text-sky-300 drop-shadow-[0_0_24px_rgba(56,189,248,0.9)]'
                      : 'text-red-500 drop-shadow-[0_0_24px_rgba(239,68,68,0.9)]'
                  }`}
                >
                  {matchResult}
                </h2>
                <p className="mt-3 text-xs text-zinc-300 tabular-nums">
                  {matchResult === 'VICTORY'
                    ? `${opponent.character.name} shattered · ${player.character.currentVit}/${player.character.maxVit} HP remaining`
                    : `${player.character.name} shattered · Opponent ${
                        oppHpHidden
                          ? '??/??'
                          : `${opponent.character.currentVit}/${opponent.character.maxVit}`
                      } HP`}
                </p>
                {battleRewards && (
                  <p className="mt-2 text-[11px] font-mono text-amber-300 tabular-nums">
                    +{battleRewards.netCoins} Coins (-{battleRewards.taxDeducted} Dokkaebi Tax) · +{battleRewards.xpAwarded} XP
                  </p>
                )}
                {monsterDropCard && matchResult === 'VICTORY' && (
                  <div className="mt-4 rounded-2xl bg-amber-500/10 border border-amber-400/45 p-3 flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300 mb-2">
                      LUCKY MONSTER SKILL DROP!
                    </span>
                    <div className="scale-90 -my-2">
                      <SkillCard skill={monsterDropCard} interactiveMode="showcase" />
                    </div>
                    <span className="mt-2 text-[10px] text-white/75">
                      Added to your Deck &amp; Skill Vault
                    </span>
                  </div>
                )}
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full border-2 border-white bg-white text-black font-crest text-base font-extrabold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnToDashboard}
                    className="w-full min-h-[40px] px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white font-crest text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-white/15 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Return to Dashboard
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
