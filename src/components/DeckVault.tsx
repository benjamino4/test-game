import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coins,
  Crown,
  Flame,
  Gift,
  Layers,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminSkillCategory,
  GameEngineConfig,
  GiftRecord,
  SkillCardData,
  StoryState,
} from '../types';
import {
  clampSkillCardLevel,
  getCardLevelTierVisuals,
  getNextLevelProgressInfo,
  getRequirementTextForLevel,
  SKILL_CARD_MAX_LEVEL,
  SKILL_CARD_UPGRADE_TIERS,
} from '../utils/cardForge';
import { calculateMarketFee } from '../utils/marketEconomy';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';
import {
  canToggleDeckCard,
  getSkillUpgradeCost,
} from '../utils/skillProgression';
import {
  computeDeckSynergySummary,
  getCardNarrativeContext,
  getUncollectedMonsterTrophies,
  LockedMonsterTrophy,
} from '../utils/deckVault';
import { SkillCard3D } from './SkillCard3D';

export interface DeckVaultProps {
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  customCategories: AdminSkillCategory[];
  recentGifts: GiftRecord[];
  storyState: StoryState;
  coins: number;
  engineConfig: GameEngineConfig;
  allies: { id: string; name: string }[];
  embedded?: boolean;
  onClose?: () => void;
  onToggleDeckCard: (cardId: string) => void;
  onUpgradeSkillCard: (
    cardId: string,
    mode: 'coins' | 'fuse'
  ) => { ok: boolean; message: string };
  onSellCardToMarket: (
    cardId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  onGiftCardToAlly: (
    cardId: string,
    recipientName: string
  ) => { ok: boolean; message: string };
  onHuntMonster?: () => void;
}

interface ArcanePalette {
  border: string;
  glowShadow: string;
  headerBg: string;
  crystalBg: string;
  crystalText: string;
  emblemText: string;
  underGlow: string;
  foilGradient: string;
  Icon: typeof Flame;
}

function getArcanePalette(card: SkillCardData): ArcanePalette {
  if (card.isCursed) {
    return {
      border: 'border-fuchsia-400/55',
      glowShadow: '0 10px 28px rgba(192, 38, 211, 0.28)',
      headerBg: 'from-fuchsia-950/90 via-[#15081d] to-rose-950/85',
      crystalBg: 'from-fuchsia-500 via-purple-600 to-rose-700',
      crystalText: 'text-fuchsia-100',
      emblemText: 'text-fuchsia-300',
      underGlow: 'rgba(217, 70, 239, 0.55)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(232,121,249,0.28) 36%, rgba(244,63,94,0.24) 50%, transparent 66%)',
      Icon: Skull,
    };
  }
  if (card.isMonsterExclusive) {
    return {
      border: 'border-purple-400/55',
      glowShadow: '0 10px 28px rgba(168, 85, 247, 0.28)',
      headerBg: 'from-purple-950/90 via-[#130b20] to-amber-950/75',
      crystalBg: 'from-amber-400 via-fuchsia-500 to-purple-700',
      crystalText: 'text-amber-100',
      emblemText: 'text-purple-200',
      underGlow: 'rgba(168, 85, 247, 0.55)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(192,132,252,0.3) 36%, rgba(251,191,36,0.24) 50%, transparent 66%)',
      Icon: Crown,
    };
  }
  if (card.type === 'attack') {
    return {
      border: 'border-rose-400/45',
      glowShadow: '0 10px 26px rgba(225, 29, 72, 0.24)',
      headerBg: 'from-rose-950/85 via-[#17090d] to-red-950/80',
      crystalBg: 'from-rose-400 via-red-600 to-rose-900',
      crystalText: 'text-rose-100',
      emblemText: 'text-rose-300',
      underGlow: 'rgba(244, 63, 94, 0.55)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(251,113,133,0.26) 36%, rgba(251,191,36,0.18) 50%, transparent 66%)',
      Icon: Flame,
    };
  }
  if (card.type === 'guard') {
    return {
      border: 'border-cyan-400/45',
      glowShadow: '0 10px 26px rgba(14, 165, 233, 0.24)',
      headerBg: 'from-sky-950/85 via-[#09121e] to-blue-950/80',
      crystalBg: 'from-cyan-300 via-sky-500 to-blue-800',
      crystalText: 'text-cyan-50',
      emblemText: 'text-cyan-300',
      underGlow: 'rgba(56, 189, 248, 0.55)',
      foilGradient:
        'linear-gradient(118deg, transparent 18%, rgba(56,189,248,0.28) 36%, rgba(186,230,253,0.2) 50%, transparent 66%)',
      Icon: Shield,
    };
  }
  return {
    border: 'border-emerald-400/45',
    glowShadow: '0 10px 26px rgba(16, 185, 129, 0.24)',
    headerBg: 'from-emerald-950/85 via-[#091713] to-amber-950/70',
    crystalBg: 'from-amber-300 via-emerald-500 to-teal-800',
    crystalText: 'text-emerald-50',
    emblemText: 'text-emerald-300',
    underGlow: 'rgba(16, 185, 129, 0.55)',
    foilGradient:
      'linear-gradient(118deg, transparent 18%, rgba(52,211,153,0.26) 36%, rgba(251,191,36,0.22) 50%, transparent 66%)',
    Icon: Zap,
  };
}

const CornerFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className={`pointer-events-none w-5 h-5 ${className}`}
    fill="none"
  >
    <path
      d="M2 16V4C2 2.89543 2.89543 2 4 2H16"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <path d="M5 10V5H10" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
    <circle cx="5" cy="5" r="1.2" fill="currentColor" />
  </svg>
);

const TactileCollectibleCard: React.FC<{
  card: SkillCardData;
  isEquipped: boolean;
  isSelected: boolean;
  index: number;
  onSelect: (cardId: string) => void;
}> = React.memo(({ card, isEquipped, isSelected, index, onSelect }) => {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [imgError, setImgError] = useState(false);

  const meta = getTcgSkillMetadata(card);
  const palette = getArcanePalette(card);
  const CardIcon = palette.Icon;
  const level = clampSkillCardLevel(card.level ?? 1);
  const tierVisuals = getCardLevelTierVisuals(level);
  const rarity = card.isCursed ? 'Cursed' : card.rarity ?? 'Common';
  const rarityShort = card.isCursed
    ? 'HEX'
    : rarity === 'God-Tier'
      ? 'GOD'
      : rarity === 'Mythic'
        ? 'MYT'
        : rarity === 'Epic'
          ? 'EPC'
          : rarity === 'Rare'
            ? 'RAR'
            : 'COM';

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 150, damping: 22 });
  const sy = useSpring(py, { stiffness: 150, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-10, 10]);
  const bgPos = useTransform([sx, sy], ([lx, ly]: number[]) => {
    const x = 50 + lx * 110;
    const y = 50 + ly * 110;
    return `${x}% ${y}%`;
  });
  const foilOpacity = useMotionValue(0);
  const smoothFoilOpacity = useSpring(foilOpacity, { stiffness: 150, damping: 22 });
  const boxShadow = useMotionTemplate`${palette.glowShadow}, inset 0 1px 0 rgba(255,255,255,0.14)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
    py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
    foilOpacity.set(1);
  };

  const resetPointer = () => {
    px.set(0);
    py.set(0);
    foilOpacity.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(0.18, index * 0.025), duration: 0.22 }}
      style={{ perspective: '900px' }}
      className="relative offscreen-auto"
    >
      {/* Floating MAX Badge on Level 10 God-Tier Cards */}
      {tierVisuals.isMaxLevel && (
        <span
          data-testid="card-max-badge"
          className={`pointer-events-none absolute -top-2 right-2 z-30 px-2 py-0.5 rounded-full border font-mono text-[9px] font-black uppercase tracking-widest leading-none ${tierVisuals.badgeClass}`}
        >
          MAX
        </span>
      )}

      <motion.button
        ref={containerRef}
        type="button"
        onClick={() => onSelect(card.id)}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
        onBlur={resetPointer}
        whileHover={{ y: -5, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        animate={{ y: isSelected ? -6 : 0, scale: isSelected ? 1.02 : 1 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        data-level-tier={tierVisuals.tier}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          ...(tierVisuals.tier === 'standard' ? { boxShadow } : {}),
        }}
        aria-label={`Inspect ${card.name}, ${rarity}, Level ${level}${isEquipped ? ', Equipped' : ''}`}
        className={`group relative w-full text-left rounded-2xl border bg-[#0e1018] overflow-hidden gpu-accelerated cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-colors ${
          tierVisuals.tier !== 'standard'
            ? `${tierVisuals.cardFrameClass} ${isEquipped ? 'ring-1 ring-emerald-400/50' : ''}`
            : isEquipped
              ? 'border-emerald-400/80 ring-1 ring-emerald-400/40'
              : palette.border
        }`}
      >
        {/* Top Header: Top-Left 'Lvl X' Badge, Card Title & Energy Cost Crystal */}
        <div
          className={`relative z-10 px-2.5 py-2 bg-gradient-to-r ${palette.headerBg} border-b border-white/10 flex items-center justify-between gap-1.5`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              data-testid="card-level-badge"
              className={`shrink-0 px-1.5 py-0.5 rounded-md border font-mono text-[9px] font-black leading-none tabular-nums whitespace-nowrap ${tierVisuals.badgeClass}`}
            >
              Lvl {level}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-extrabold tracking-tight text-white truncate leading-tight">
                {card.name}
              </p>
              <p className="text-[9px] font-mono uppercase tracking-wider text-white/55 truncate">
                {meta.typeLabel}
              </p>
            </div>
          </div>

          <div
            className={`relative shrink-0 w-7 h-7 rotate-45 rounded-[6px] bg-gradient-to-br ${palette.crystalBg} border border-white/40 shadow-md flex items-center justify-center`}
            title={`Mana Cost ${card.cost ?? 1}`}
          >
            <span
              className={`-rotate-45 font-crest text-xs font-black tabular-nums leading-none ${palette.crystalText}`}
            >
              {card.cost ?? 1}
            </span>
          </div>
        </div>

        {/* Central Illustrated / Holographic Art Frame */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#06070b]">
          {!imgError ? (
            <img
              src={meta.artworkUrl}
              alt={card.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              style={{
                objectPosition: `${card.artPositionX ?? 50}% ${card.artPositionY ?? 50}%`,
                transform: `scale(${card.artScale ?? 1})`,
              }}
              className="w-full h-full object-cover pointer-events-none transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-zinc-900 to-black text-white/60">
              <CardIcon className="w-7 h-7" aria-hidden="true" />
              <span className="text-[10px] font-bold">{card.name}</span>
            </div>
          )}

          {/* Subtle vignette scrim for contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0F] via-transparent to-black/25"
          />

          {/* Level 10 Subtle Cosmic Particle Effect inside Deck Card */}
          {tierVisuals.isMaxLevel && (
            <div
              aria-hidden="true"
              data-testid="card-cosmic-particles"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            >
              <span className="animate-cosmic-particle absolute bottom-4 left-4 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.95)]" />
              <span
                className="animate-cosmic-particle absolute bottom-6 right-5 w-1.5 h-1.5 rounded-full bg-fuchsia-300 shadow-[0_0_8px_rgba(232,121,249,0.95)]"
                style={{ animationDelay: '0.6s' }}
              />
              <span
                className="animate-cosmic-particle absolute bottom-3 left-1/2 w-1 h-1 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.95)]"
                style={{ animationDelay: '1.2s' }}
              />
              <span
                className="animate-cosmic-particle absolute top-8 left-6 w-1 h-1 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]"
                style={{ animationDelay: '1.75s' }}
              />
            </div>
          )}

          {/* Rarity Emblem (Top Right inside Art Frame) */}
          <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded bg-black/85 border border-white/20 flex items-center gap-1">
            <CardIcon className={`w-2.5 h-2.5 ${palette.emblemText}`} aria-hidden="true" />
            <span className={`font-mono text-[9px] font-black tracking-wider ${palette.emblemText}`}>
              {rarityShort}
            </span>
          </div>

          {/* EQUIPPED Ribbon (Bottom Left inside Art Frame so it never overlaps top-left Lvl badge) */}
          {isEquipped && (
            <div className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded bg-emerald-500 text-black font-mono text-[9px] font-black uppercase tracking-wider shadow-[0_0_12px_rgba(16,185,129,0.75)] flex items-center gap-1">
              <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
              EQUIPPED
            </div>
          )}
        </div>

        {/* Bottom Frosted-Glass Lore & Effect Box */}
        <div className="relative z-10 px-2.5 py-2 bg-[#0d1018]/95 border-t border-white/10 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className={`text-[10px] font-black uppercase tracking-wider ${palette.emblemText} truncate`}>
              {meta.moveLabel}
            </span>
            <span className="font-crest text-sm font-black text-white tabular-nums shrink-0 leading-none">
              {meta.impactStat}
            </span>
          </div>
          <p className="text-[10px] font-medium text-white/80 leading-snug line-clamp-1">
            {card.effect}
          </p>
          <p className="text-[9px] text-white/45 leading-tight line-clamp-1">
            {card.lore || meta.collectorNumber}
          </p>
        </div>

        {/* Pointer-Reactive Specular Foil Sheen */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            opacity: smoothFoilOpacity,
            backgroundImage: palette.foilGradient,
            backgroundSize: '240% 240%',
            backgroundPosition: bgPos,
            mixBlendMode: 'screen',
          }}
        />
      </motion.button>
    </motion.div>
  );
});

const LockedMonsterCard: React.FC<{
  trophy: LockedMonsterTrophy;
  onInspectLocked: () => void;
}> = ({ trophy, onInspectLocked }) => {
  return (
    <button
      type="button"
      onClick={onInspectLocked}
      title={trophy.dropHint}
      aria-label={`Locked Monster Relic ${trophy.skill.name}, ${trophy.dropHint}`}
      className="group relative w-full text-left rounded-2xl border border-dashed border-purple-400/35 bg-[#0b0c12]/90 overflow-hidden cursor-pointer hover:border-purple-300/70 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
    >
      <div className="px-2.5 py-2 bg-[#12101d] border-b border-white/10 flex items-center justify-between gap-1.5">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-bold text-white/55 truncate leading-tight">
            {trophy.skill.name}
          </p>
          <p className="text-[9px] font-mono uppercase tracking-wider text-purple-300/70">
            {trophy.monsterTier} Relic
          </p>
        </div>
        <span className="shrink-0 w-6 h-6 rounded-md bg-white/5 border border-white/15 flex items-center justify-center text-white/45">
          <Lock className="w-3 h-3" aria-hidden="true" />
        </span>
      </div>

      {/* Silhouette Artwork Frame */}
      <div className="relative aspect-[4/3] w-full bg-gradient-to-b from-[#161224] to-[#08090e] flex flex-col items-center justify-center p-3 text-center">
        <Crown
          className="w-9 h-9 text-purple-300/20 group-hover:text-purple-300/45 transition-colors mb-1.5"
          aria-hidden="true"
        />
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-purple-200/65">
          Uncollected Relic
        </span>
        <span className="mt-1 text-[9px] text-white/45 line-clamp-2">
          {trophy.monsterName} · {trophy.dropRatePct}% Drop
        </span>

        {/* Hover / Focus Drop-Hint Tooltip Overlay */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-black/90 border border-purple-400/45 px-2 py-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150">
          <p className="text-[9px] font-semibold text-purple-100 leading-snug">
            {trophy.dropHint}
          </p>
        </div>
      </div>

      <div className="px-2.5 py-2 bg-[#0b0d14] border-t border-white/10">
        <p className="text-[9px] text-white/50 truncate">
          Omen: {trophy.omenArenaName}
        </p>
      </div>
    </button>
  );
};

export const DeckVault: React.FC<DeckVaultProps> = ({
  inventoryCards,
  activeDeckIds,
  customCategories,
  recentGifts,
  storyState,
  coins,
  engineConfig,
  allies,
  embedded = false,
  onClose,
  onToggleDeckCard,
  onUpgradeSkillCard,
  onSellCardToMarket,
  onGiftCardToAlly,
  onHuntMonster,
}) => {
  const [deckCategory, setDeckCategory] = useState<string>('all');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [lockedPreview, setLockedPreview] = useState<LockedMonsterTrophy | null>(null);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [inspectAction, setInspectAction] = useState<'none' | 'sell' | 'gift'>('none');
  const [sellAskingPrice, setSellAskingPrice] = useState('150');
  const [giftRecipient, setGiftRecipient] = useState(
    allies[0]?.name ?? 'Yoo_Joonghyuk'
  );

  const activeDeckCards = useMemo(
    () => inventoryCards.filter((c) => activeDeckIds.includes(c.id)),
    [inventoryCards, activeDeckIds]
  );

  const coreSlots = useMemo(
    () => Array.from({ length: 4 }, (_, idx) => activeDeckCards[idx] ?? null),
    [activeDeckCards]
  );
  const overflowEquippedCount = Math.max(0, activeDeckCards.length - 4);
  const filledCoreCount = Math.min(4, activeDeckCards.length);

  const synergy = useMemo(
    () => computeDeckSynergySummary(activeDeckCards),
    [activeDeckCards]
  );

  const lockedMonsterTrophies = useMemo(
    () => getUncollectedMonsterTrophies(inventoryCards),
    [inventoryCards]
  );

  const customCategorySlugs = useMemo(
    () => new Set(customCategories.map((cat) => cat.slug.toLowerCase())),
    [customCategories]
  );

  const filterTabs = useMemo(() => {
    const counts = {
      all: inventoryCards.length,
      cursed: inventoryCards.filter((c) => Boolean(c.isCursed)).length,
      attack: inventoryCards.filter((c) => !c.isCursed && c.type === 'attack').length,
      guard: inventoryCards.filter((c) => !c.isCursed && c.type === 'guard').length,
      utility: inventoryCards.filter((c) => !c.isCursed && c.type === 'utility').length,
      monster: inventoryCards.filter((c) => Boolean(c.isMonsterExclusive) && !c.isCursed).length,
    };

    return [
      { id: 'all', label: 'ALL', count: counts.all, glow: 'rgba(255,255,255,0.4)' },
      { id: 'cursed', label: 'CURSED', count: counts.cursed, glow: 'rgba(217,70,239,0.55)' },
      ...customCategories.map((cat) => ({
        id: `cat-${cat.slug}`,
        label: cat.name.toUpperCase(),
        count: inventoryCards.filter(
          (c) =>
            !c.isCursed &&
            (c.category || '').trim().toLowerCase() === cat.slug.toLowerCase()
        ).length,
        glow: 'rgba(168,85,247,0.55)',
      })),
      { id: 'attack', label: 'ATTACK', count: counts.attack, glow: 'rgba(244,63,94,0.55)' },
      { id: 'guard', label: 'GUARD', count: counts.guard, glow: 'rgba(56,189,248,0.55)' },
      { id: 'utility', label: 'UTILITY', count: counts.utility, glow: 'rgba(16,185,129,0.55)' },
      {
        id: 'monster',
        label: 'MONSTER',
        count: counts.monster + lockedMonsterTrophies.length,
        glow: 'rgba(168,85,247,0.55)',
      },
    ];
  }, [inventoryCards, customCategories, lockedMonsterTrophies.length]);

  const filteredCards = useMemo(() => {
    if (deckCategory === 'all') return inventoryCards;
    if (deckCategory === 'cursed') {
      return inventoryCards.filter((c) => Boolean(c.isCursed));
    }
    if (deckCategory === 'monster') {
      return inventoryCards.filter((c) => Boolean(c.isMonsterExclusive) && !c.isCursed);
    }
    if (deckCategory.startsWith('cat-')) {
      const slug = deckCategory.slice(4).toLowerCase();
      return inventoryCards.filter(
        (c) => !c.isCursed && (c.category || '').trim().toLowerCase() === slug
      );
    }
    return inventoryCards.filter((c) => !c.isCursed && c.type === deckCategory);
  }, [deckCategory, inventoryCards]);

  const showLockedTrophies = deckCategory === 'monster' || deckCategory === 'all';

  const selectedCard = useMemo(
    () =>
      selectedCardId
        ? inventoryCards.find((c) => c.id === selectedCardId) ?? null
        : null,
    [inventoryCards, selectedCardId]
  );

  const handleQuickUnequip = (card: SkillCardData) => {
    const check = canToggleDeckCard({
      card,
      inventoryCards,
      activeDeckIds,
    });
    if (!check.ok) {
      setVaultNotice(check.error);
      return;
    }
    onToggleDeckCard(card.id);
    setVaultNotice(`Unequipped ${card.name} from Active Loadout.`);
  };

  const handleToggleFromInspector = (card: SkillCardData) => {
    const check = canToggleDeckCard({
      card,
      inventoryCards,
      activeDeckIds,
    });
    if (!check.ok) {
      setVaultNotice(check.error);
      return;
    }
    onToggleDeckCard(card.id);
    setVaultNotice(
      check.nextAction === 'remove'
        ? `${card.name} returned to Reserve Vault.`
        : `${card.name} equipped into Active Loadout!`
    );
  };

  const handleSelectVaultCard = useCallback((cardId: string) => {
    setVaultNotice(null);
    setInspectAction('none');
    setLockedPreview(null);
    setSelectedCardId(cardId);
  }, []);

  const selectedDuplicateCount = useMemo(() => {
    if (!selectedCard) return 0;
    return inventoryCards.filter(
      (c) => c.id !== selectedCard.id && c.name === selectedCard.name
    ).length;
  }, [inventoryCards, selectedCard]);

  const selectedNarrative = useMemo(
    () => (selectedCard ? getCardNarrativeContext(selectedCard, storyState) : null),
    [selectedCard, storyState]
  );

  // Unused set check to keep custom categories cleanly supported if needed
  void customCategorySlugs;

  const shellInner = (
    <div
      className={
        embedded
          ? 'relative w-full flex-1 min-h-0 rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-white/10 border-t border-t-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
          : 'relative w-full max-w-[1060px] h-[94dvh] max-h-[860px] rounded-2xl bg-slate-950/75 backdrop-blur-xl border border-white/10 border-t border-t-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden'
      }
    >
      {/* Subtle Constellation Dust & Atmospheric Gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div
          className="animate-constellation-a absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 14% 22%, rgba(255,255,255,0.55) 0%, transparent 100%), radial-gradient(1px 1px at 38% 12%, rgba(56,189,248,0.65) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 72% 28%, rgba(251,191,36,0.5) 0%, transparent 100%), radial-gradient(1px 1px at 88% 64%, rgba(217,70,239,0.5) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 24% 78%, rgba(255,255,255,0.4) 0%, transparent 100%)',
          }}
        />
        <div
          className="animate-constellation-b absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(1px 1px at 56% 42%, rgba(255,255,255,0.45) 0%, transparent 100%), radial-gradient(1.5px 1.5px at 82% 16%, rgba(56,189,248,0.5) 0%, transparent 100%), radial-gradient(1px 1px at 12% 58%, rgba(16,185,129,0.45) 0%, transparent 100%), radial-gradient(1px 1px at 64% 84%, rgba(244,63,94,0.45) 0%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.08) 0%, transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(168,85,247,0.08) 0%, transparent 55%)',
          }}
        />
      </div>

      {/* Ornate Runic Corner Filigree */}
      <CornerFiligree className="absolute top-2.5 left-2.5 z-20 text-amber-300/40" />
      <CornerFiligree className="absolute top-2.5 right-2.5 z-20 rotate-90 text-amber-300/40" />
      <CornerFiligree className="absolute bottom-2.5 left-2.5 z-20 -rotate-90 text-cyan-300/35" />
      <CornerFiligree className="absolute bottom-2.5 right-2.5 z-20 rotate-180 text-cyan-300/35" />

      {/* 1. TOP GRIMOIRE BAR (Only shown in modal mode or compact summary when embedded) */}
      {!embedded && (
        <header className="relative z-10 px-3 sm:px-6 py-2.5 sm:py-3 border-b border-white/10 bg-[#0c0e16]/95 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from Deck Vault"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#161924] hover:bg-[#1f2433] border border-white/15 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <div className="text-center min-w-0 flex-1">
            <h2 className="font-crest text-[13px] sm:text-lg font-extrabold uppercase tracking-[0.1em] sm:tracking-[0.2em] text-white whitespace-nowrap">
              TACTICAL DECK VAULT
            </h2>
            <p className="font-mono text-[10px] text-white/60 tabular-nums whitespace-nowrap">
              <span>{filledCoreCount}/4 Slots</span>
              <span aria-hidden="true"> · </span>
              <span>{activeDeckCards.length} Active</span>
              <span aria-hidden="true"> · </span>
              <span>{inventoryCards.length} Vault</span>
            </p>
          </div>

          <div className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0 whitespace-nowrap">
            <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>{coins.toLocaleString()}</span>
          </div>
        </header>
      )}

        {/* 1B. SCULPTED ACTIVE LOADOUT TRAY (4 RECESSED SLOTS) */}
        <section
          aria-label="Active Loadout Tray"
          className="relative z-10 px-3 sm:px-6 py-2.5 sm:py-3 bg-slate-950/55 backdrop-blur-md border-b border-white/10 shrink-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar">
              <Layers className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] text-white/85 whitespace-nowrap">
                Active Loadout
              </span>
              <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                {filledCoreCount}/4 Equipped
              </span>
              {overflowEquippedCount > 0 && (
                <span className="font-mono text-[10px] text-white/55 tabular-nums whitespace-nowrap">
                  (+{overflowEquippedCount} <span className="hidden sm:inline">in Battle </span>Pool)
                </span>
              )}
            </div>

            {vaultNotice && (
              <p
                role="status"
                className="text-[11px] font-semibold text-amber-300 truncate max-w-full"
              >
                {vaultNotice}
              </p>
            )}
          </div>

          {/* 4 Recessed Metallic Slots */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {coreSlots.map((card, slotIdx) => {
              if (!card) {
                return (
                  <div
                    key={`empty-slot-${slotIdx}`}
                    data-testid="loadout-slot-empty"
                    className="h-[62px] rounded-xl border border-dashed border-white/20 bg-[#07080d] shadow-[inset_0_3px_10px_rgba(0,0,0,0.9)] flex items-center justify-center gap-2 px-3 text-white/35"
                  >
                    <Sparkles className="w-3.5 h-3.5 opacity-50" aria-hidden="true" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                      Empty Rune Slot
                    </span>
                  </div>
                );
              }

              const meta = getTcgSkillMetadata(card);
              const palette = getArcanePalette(card);

              return (
                <div
                  key={`slot-${card.id}`}
                  data-testid="loadout-slot-filled"
                  className={`group relative h-[62px] rounded-xl border ${palette.border} bg-[#111420] shadow-[inset_0_2px_10px_rgba(0,0,0,0.85),0_4px_14px_rgba(0,0,0,0.5)] flex items-center overflow-hidden transition-colors`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setVaultNotice(null);
                      setInspectAction('none');
                      setLockedPreview(null);
                      setSelectedCardId(card.id);
                    }}
                    aria-label={`Inspect equipped card ${card.name}`}
                    className="flex-1 h-full min-w-0 px-2.5 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {/* Miniature Holographic Art Thumbnail */}
                    <div className="relative w-10 h-11 rounded-lg overflow-hidden border border-white/20 shrink-0 bg-black">
                      <img
                        src={meta.artworkUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover pointer-events-none"
                      />
                      <span
                        className={`absolute bottom-0 right-0 px-1 py-[1px] bg-black/85 font-crest text-[10px] font-black leading-none tabular-nums ${palette.emblemText}`}
                      >
                        {card.cost ?? 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 pr-5">
                      <p className="text-[11px] font-extrabold text-white truncate leading-tight">
                        {card.name}
                      </p>
                      <p className="font-mono text-[9px] text-white/60 tabular-nums truncate mt-0.5">
                        Lv.{card.level ?? 1} · {meta.impactStat}
                      </p>
                    </div>
                  </button>

                  {/* Quick-Unequip Button */}
                  <button
                    type="button"
                    onClick={() => handleQuickUnequip(card)}
                    aria-label={`Quick unequip ${card.name}`}
                    title={`Quick unequip ${card.name}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-black/75 border border-white/15 text-white/65 hover:text-rose-200 hover:border-rose-400/60 hover:bg-rose-950/80 opacity-85 sm:opacity-55 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 flex items-center justify-center transition-all cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. BEVELED METALLIC FILTER TABS & DECK SYNERGY SUMMARY */}
        <div className="relative z-10 px-4 sm:px-6 py-2.5 bg-[#0a0c13] border-b border-white/10 shrink-0 space-y-2.5">
          <div
            role="tablist"
            aria-label="Deck card categories"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          >
            {filterTabs.map((tab) => {
              const selected = deckCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setDeckCategory(tab.id)}
                  style={
                    selected
                      ? {
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 16px ${tab.glow}`,
                        }
                      : {
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -2px 4px rgba(0,0,0,0.65)',
                        }
                  }
                  className={`relative shrink-0 min-h-[34px] px-3 py-1.5 rounded-lg border text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-gradient-to-b from-[#252b3f] to-[#131723] border-white/45 text-white'
                      : 'bg-gradient-to-b from-[#151824] to-[#0d0f17] border-white/10 text-white/60 hover:text-white hover:border-white/25'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      selected ? 'text-cyan-300' : 'text-white/45'
                    }`}
                  >
                    {tab.count}
                  </span>
                  {selected && (
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: tab.glow }}
                      className="absolute inset-x-2 -bottom-[1px] h-[2px] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact Deck Synergy / Loadout Summary Bar */}
          <div className="rounded-xl bg-[#0d1018] border border-white/10 px-3 py-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.75)] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-white/80">
              <span>
                Deck Power <strong className="text-amber-300">{synergy.totalPower}</strong>
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span>
                Avg Cost <strong className="text-cyan-300">{synergy.averageCost}</strong>
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="text-rose-300">ATK {synergy.attackCount}</span>
              <span className="text-sky-300">DEF {synergy.guardCount}</span>
              <span className="text-emerald-300">UTL {synergy.utilityCount}</span>
              <span className={synergy.cursedCount > 0 ? 'text-fuchsia-300' : 'text-white/45'}>
                HEX {synergy.cursedCount}/1
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-white/75">
              <span className="uppercase tracking-wider text-white/45">Synergy:</span>
              {synergy.activeBonuses.length > 0 ? (
                <span>{synergy.activeBonuses.join(' · ')}</span>
              ) : (
                <span className="text-white/45">Equip 2+ matching stigmas for bonus</span>
              )}
            </div>
          </div>
        </div>

        {/* 3. MULTI-COLUMN TACTILE CARD GRID */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-4 no-scrollbar">
          {filteredCards.length === 0 && !(showLockedTrophies && lockedMonsterTrophies.length > 0) ? (
            <div className="h-full min-h-[220px] rounded-2xl border border-dashed border-white/15 bg-[#0c0e16]/70 flex flex-col items-center justify-center text-center p-6">
              <Layers className="w-8 h-8 text-white/30 mb-2" aria-hidden="true" />
              <p className="text-sm font-bold text-white/80">No stigmas forged in this archive yet</p>
              <p className="mt-1 text-xs text-white/50">
                Open Dokkaebi Skill Packs or slay PVM Monsters to expand your Tactical Grimoire.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredCards.length > 0 && (
                <div
                  data-testid="vault-card-grid"
                  className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
                >
                  {filteredCards.map((skill, idx) => (
                    <TactileCollectibleCard
                      key={skill.id}
                      card={skill}
                      isEquipped={activeDeckIds.includes(skill.id)}
                      isSelected={selectedCardId === skill.id}
                      index={idx}
                      onSelect={handleSelectVaultCard}
                    />
                  ))}
                </div>
              )}

              {/* Uncollected Monster Trophy Relics (Silhouette + Drop Hint Tooltips) */}
              {showLockedTrophies && lockedMonsterTrophies.length > 0 && (
                <section aria-label="Uncollected Monster Trophy Relics" className="pt-2">
                  <div className="flex items-baseline justify-between gap-2 pb-2 mb-3 border-b border-purple-400/20">
                    <div>
                      <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-purple-200">
                        Uncollected Monster Trophy Relics
                      </h3>
                      <p className="text-[11px] text-white/50">
                        Hover or select any locked relic silhouette to inspect its PVM hunt drop source.
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-purple-300 tabular-nums shrink-0">
                      {lockedMonsterTrophies.length} Locked
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {lockedMonsterTrophies.map((trophy) => (
                      <LockedMonsterCard
                        key={trophy.id}
                        trophy={trophy}
                        onInspectLocked={() => {
                          setSelectedCardId(null);
                          setLockedPreview(trophy);
                        }}
                      />
                    ))}
                  </div>
                </section>
              )}

              {recentGifts.length > 0 && (
                <div className="rounded-xl bg-[#0d1018] border border-white/10 px-3.5 py-2.5 space-y-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                    Recent Ally Transfers
                  </p>
                  {recentGifts.slice(0, 3).map((g) => (
                    <p key={g.id} className="text-xs text-white/75">
                      Gifted <strong>{g.cardName}</strong> to {g.recipientName}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
  );

  const modals = (
    <>
      {/* 4. 3D-INSPECTABLE CARD MODAL / ACTION DRAWER */}
      <AnimatePresence>
        {selectedCard && selectedNarrative && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[135] bg-black/90 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            onClick={() => {
              setSelectedCardId(null);
              setInspectAction('none');
            }}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 14 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Card Inspector: ${selectedCard.name}`}
              className="relative w-full max-w-[680px] max-h-[92dvh] overflow-y-auto no-scrollbar rounded-2xl bg-[#0c0e16] border border-white/25 p-5 sm:p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCardId(null);
                    setInspectAction('none');
                  }}
                  aria-label="Back from card inspection"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </button>

                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                  {selectedCard.isCursed
                    ? 'CURSED · 1X USE'
                    : `${selectedCard.rarity ?? 'Common'} · ${selectedCard.type}`}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-start">
                {/* Left: 3D-Inspectable Two-Sided Card */}
                <div className="flex flex-col items-center justify-center py-2">
                  <div className="scale-110 origin-center my-2">
                    <SkillCard3D skill={selectedCard} isRevealed showControls />
                  </div>
                  <span className="mt-4 font-mono text-[10px] text-white/50 text-center">
                    Drag 360° to inspect front &amp; embossed back seal
                  </span>
                </div>

                {/* Right: Narrative Flavor, Story/Trophy Link, Math & Actions */}
                <div className="space-y-3 text-left min-w-0">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-crest text-2xl font-extrabold uppercase tracking-wide text-white">
                        {selectedCard.name}
                      </h3>
                      <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums shrink-0">
                        Lv.{selectedCard.level ?? 1}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-amber-300/90 mt-0.5">
                      {selectedNarrative.originLabel}
                    </p>
                    <p className="mt-2 text-xs text-white/80 leading-relaxed">
                      {selectedNarrative.narrativeText}
                    </p>
                  </div>

                  {/* Linked Story Fragment / Giant Story Lore */}
                  {selectedNarrative.storyConnection && (
                    <div className="rounded-xl bg-[#111524] border border-amber-400/25 p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          {selectedNarrative.storyConnection.giantStoryTitle}
                        </span>
                        <span className="font-mono text-[10px] text-white/75 tabular-nums">
                          {selectedNarrative.storyConnection.isAwakened
                            ? 'Awakened'
                            : `${selectedNarrative.storyConnection.fragmentProgress}/${selectedNarrative.storyConnection.requiredCount} Fragments`}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/65">
                        Narrative Resonance: “{selectedNarrative.storyConnection.fragmentName}”
                      </p>
                    </div>
                  )}

                  {/* Full Level 1–10 Progress Bar & Next-Level Requirement */}
                  {(() => {
                    const nextInfo = getNextLevelProgressInfo(selectedCard);
                    const selTierVisuals = getCardLevelTierVisuals(nextInfo.currentLevel);
                    return (
                      <div
                        data-testid="level-1-10-progress-bar"
                        className="rounded-xl bg-black/55 border border-white/15 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums">
                          <span className="text-cyan-300 font-bold uppercase tracking-wider">
                            Level {nextInfo.currentLevel} / {SKILL_CARD_MAX_LEVEL} · {selTierVisuals.label}
                          </span>
                          <span className="text-white/75">
                            {nextInfo.playsCurrent} Plays · {nextInfo.winsCurrent} Wins
                          </span>
                        </div>

                        {/* 10-Tier Segmented Level Bar (Lv.1 - Lv.10) */}
                        <div
                          aria-label={`Card Level ${nextInfo.currentLevel} of 10`}
                          className="grid grid-cols-10 gap-1"
                        >
                          {Array.from({ length: SKILL_CARD_MAX_LEVEL }, (_, i) => i + 1).map(
                            (lv) => {
                              const unlocked = lv <= nextInfo.currentLevel;
                              const isNext = nextInfo.nextLevel === lv;
                              const segClass = !unlocked
                                ? isNext
                                  ? 'bg-cyan-400/25 border border-cyan-400/60'
                                  : 'bg-white/10'
                                : lv === 10
                                  ? 'bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-300 shadow-[0_0_8px_rgba(244,114,182,0.75)]'
                                  : lv >= 7
                                    ? 'bg-gradient-to-r from-amber-300 to-yellow-500'
                                    : lv >= 4
                                      ? 'bg-gradient-to-r from-slate-100 to-slate-300'
                                      : 'bg-gradient-to-r from-cyan-400 to-emerald-300';
                              return (
                                <div key={lv} className="space-y-0.5 text-center">
                                  <div className={`h-2 rounded-full transition-all ${segClass}`} />
                                  <span
                                    className={`block font-mono text-[8px] tabular-nums ${
                                      unlocked
                                        ? 'text-white font-bold'
                                        : isNext
                                          ? 'text-cyan-300'
                                          : 'text-white/35'
                                    }`}
                                  >
                                    {lv}
                                  </span>
                                </div>
                              );
                            }
                          )}
                        </div>

                        {/* Next Level Requirement & Fractional Progress */}
                        <div
                          data-testid="next-level-requirement"
                          className="rounded-lg bg-[#101423] border border-cyan-400/25 px-2.5 py-2 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              {nextInfo.isMaxLevel
                                ? 'MAX LEVEL REACHED'
                                : `Next Unlock · Level ${nextInfo.nextLevel}`}
                            </span>
                            <span className="font-mono text-[10px] text-cyan-200 tabular-nums">
                              {nextInfo.progressPct}%
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-white/90 leading-snug">
                            {nextInfo.formattedSummary}
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-fuchsia-400 transition-all"
                              style={{ width: `${nextInfo.progressPct}%` }}
                            />
                          </div>
                          <p className="font-mono text-[9px] text-white/55">
                            Scaling: +2 Base Damage / +1 Effect value per level ·{' '}
                            {selectedCard.xp ?? 0}/{engineConfig.skillXpPerLevel} XP
                          </p>
                        </div>

                        {/* Full Level 2–10 Milestone Schedule */}
                        <details className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5 text-[10px]">
                          <summary className="font-mono font-bold uppercase tracking-wider text-white/70 cursor-pointer select-none">
                            View Level 2–10 Milestones
                          </summary>
                          <div className="mt-2 space-y-1 max-h-32 overflow-y-auto pr-1">
                            {SKILL_CARD_UPGRADE_TIERS.map((tier) => (
                              <div
                                key={tier}
                                className={`flex items-baseline justify-between gap-2 py-0.5 ${
                                  tier <= nextInfo.currentLevel
                                    ? 'text-emerald-300/85'
                                    : tier === nextInfo.nextLevel
                                      ? 'text-cyan-200 font-bold'
                                      : 'text-white/55'
                                }`}
                              >
                                <span className="font-mono shrink-0">Lv.{tier}</span>
                                <span className="text-right truncate">
                                  {getRequirementTextForLevel(selectedCard, tier)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </details>

                        <p className="font-mono text-[11px] text-white/85 leading-relaxed pt-1 border-t border-white/10">
                          {selectedCard.mathBreakdown ??
                            `${selectedCard.effect} applied directly during clash resolution.`}
                        </p>
                      </div>
                    );
                  })()}

                  {selectedCard.isCursed && (
                    <div className="rounded-xl bg-rose-950/50 border border-rose-400/40 p-2.5 text-[11px] text-rose-100">
                      <strong className="uppercase tracking-wider text-rose-300">
                        Cursed Recoil:{' '}
                      </strong>
                      {selectedCard.cursePenaltyText ??
                        'Inflicts self-recoil upon activation and vanishes after 1 use.'}
                    </div>
                  )}

                  {vaultNotice && (
                    <p
                      role="status"
                      className="text-xs font-bold text-emerald-300 bg-emerald-950/35 border border-emerald-400/30 rounded-lg px-3 py-2"
                    >
                      {vaultNotice}
                    </p>
                  )}

                  {/* Primary Card Action Buttons: EQUIP/UNEQUIP, UPGRADE/FUSE, SELL, GIFT */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleFromInspector(selectedCard)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        activeDeckIds.includes(selectedCard.id)
                          ? 'bg-emerald-400 hover:bg-emerald-300 text-black'
                          : 'bg-white hover:bg-zinc-200 text-black'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {activeDeckIds.includes(selectedCard.id) ? 'Unequip' : 'Equip'}
                    </button>

                    <button
                      type="button"
                      disabled={
                        clampSkillCardLevel(selectedCard.level ?? 1) >=
                        SKILL_CARD_MAX_LEVEL
                      }
                      onClick={() => {
                        const mode = selectedDuplicateCount > 0 ? 'fuse' : 'coins';
                        const res = onUpgradeSkillCard(selectedCard.id, mode);
                        setVaultNotice(res.message);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-200 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {clampSkillCardLevel(selectedCard.level ?? 1) >=
                      SKILL_CARD_MAX_LEVEL
                        ? 'MAX LEVEL (Lv.10)'
                        : selectedDuplicateCount > 0
                          ? `Fuse Dup (${selectedDuplicateCount})`
                          : `Upgrade (${getSkillUpgradeCost(selectedCard.level ?? 1)}C)`}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setInspectAction((prev) => (prev === 'sell' ? 'none' : 'sell'))
                      }
                      className={`min-h-[38px] px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        inspectAction === 'sell'
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      Sell
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setInspectAction((prev) => (prev === 'gift' ? 'none' : 'gift'))
                      }
                      className={`min-h-[38px] px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        inspectAction === 'gift'
                          ? 'bg-cyan-400 text-black border-cyan-300'
                          : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                      Gift
                    </button>
                  </div>

                  {inspectAction === 'sell' && (
                    <div className="rounded-xl bg-black/60 border border-amber-400/35 p-3 space-y-2">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Asking Price (Coins)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          value={sellAskingPrice}
                          onChange={(e) => setSellAskingPrice(e.target.value)}
                          aria-label="Asking price in coins"
                          className="w-24 rounded-lg bg-black/75 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onSellCardToMarket(
                              selectedCard.id,
                              Number(sellAskingPrice) || 0
                            );
                            setVaultNotice(res.message);
                            if (res.ok) {
                              setInspectAction('none');
                              setSelectedCardId(null);
                            }
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 text-black text-xs font-black uppercase cursor-pointer hover:bg-amber-300"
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
                        coins · Net:{' '}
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

                  {inspectAction === 'gift' && (
                    <div className="rounded-xl bg-black/60 border border-cyan-400/35 p-3 space-y-2">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Recipient Contender Handle
                      </label>
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {allies.map((ally) => (
                          <button
                            key={ally.id}
                            type="button"
                            onClick={() => setGiftRecipient(ally.name)}
                            className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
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
                          className="flex-1 min-w-0 rounded-lg bg-black/75 border border-white/25 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = onGiftCardToAlly(selectedCard.id, giftRecipient);
                            setVaultNotice(res.message);
                            if (res.ok) {
                              setInspectAction('none');
                              setSelectedCardId(null);
                            }
                          }}
                          className="py-1.5 px-3 rounded-lg bg-cyan-400 text-black text-xs font-black uppercase cursor-pointer hover:bg-cyan-300 shrink-0"
                        >
                          Send Gift
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* LOCKED MONSTER TROPHY HINT DIALOG */}
        {lockedPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[135] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setLockedPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Locked Relic: ${lockedPreview.skill.name}`}
              className="w-full max-w-[380px] rounded-2xl bg-[#0c0e16] border border-purple-400/45 p-5 text-white shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                  Locked Monster Trophy Relic
                </span>
                <button
                  type="button"
                  onClick={() => setLockedPreview(null)}
                  aria-label="Close locked relic hint"
                  className="w-7 h-7 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-400/40 flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6 text-purple-300" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-crest text-xl font-extrabold uppercase text-white leading-tight">
                    {lockedPreview.skill.name}
                  </h3>
                  <p className="font-mono text-[11px] text-purple-200/80">
                    {lockedPreview.skill.effect} · {lockedPreview.skill.rarity}
                  </p>
                </div>
              </div>

              <p className="text-xs text-white/75 leading-relaxed">
                {lockedPreview.skill.lore}
              </p>

              <div className="rounded-xl bg-black/55 border border-purple-400/30 p-3 space-y-1 text-xs">
                <p className="font-semibold text-purple-200">{lockedPreview.dropHint}</p>
                <p className="font-mono text-[10px] text-white/55">
                  Bad Omen Scenario: {lockedPreview.omenArenaName}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLockedPreview(null)}
                  className="flex-1 min-h-[38px] rounded-lg bg-white/10 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                >
                  Close
                </button>
                {onHuntMonster && (
                  <button
                    type="button"
                    onClick={() => {
                      setLockedPreview(null);
                      onClose?.();
                      onHuntMonster();
                    }}
                    className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-black uppercase tracking-wider text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sword className="w-3.5 h-3.5" aria-hidden="true" />
                    Hunt in PVM
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  if (embedded) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {shellInner}
        {modals}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[95] bg-black/90 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tactical Deck Vault"
    >
      {shellInner}
      {modals}
    </motion.div>
  );
};
