import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Shield,
  Sparkles,
  Sword,
  Zap,
} from 'lucide-react';
import {
  AdminSkillCategory,
  GameEngineConfig,
  SkillCardData,
} from '../types';
import {
  computeCarouselCardTransform,
  resolveSwipeSnapIndex,
} from '../utils/carousel3d';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  getDismantleCoinValue,
  resolveLoadoutSlots,
} from '../utils/skillProgression';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';
import { BatSilhouetteSvg, SkillCard, SkillVectorArt } from './SkillCard';

export interface DeckProps {
  isOpen: boolean;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  customCategories: AdminSkillCategory[];
  engineConfig: GameEngineConfig;
  selectedCard: SkillCardData | null;
  actionNotice: string | null;
  onSelectCard: (card: SkillCardData | null) => void;
  onCloseArchive: () => void;
  onToggleEquip: (card: SkillCardData) => void;
  onDismantleCard: (cardId: string) => { ok: boolean; message: string };
}

function getRarityVisuals(card: SkillCardData): {
  label: string;
  textClass: string;
  borderGlow: string;
  surfaceBg: string;
  spotlight: string;
} {
  if (card.isCursed) {
    return {
      label: 'CURSED · 1X',
      textClass: 'text-rose-300 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]',
      borderGlow:
        'border-rose-500/60 shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_32px_rgba(225,29,72,0.38)]',
      surfaceBg:
        'linear-gradient(165deg, rgba(56,10,34,0.94) 0%, rgba(18,5,24,0.97) 55%, rgba(6,2,10,0.99) 100%)',
      spotlight: 'rgba(244, 63, 94, 0.36)',
    };
  }

  switch (card.rarity) {
    case 'Mythic':
      return {
        label: 'MYTHIC',
        textClass: 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]',
        borderGlow:
          'border-amber-300/60 shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_30px_rgba(245,158,11,0.34)]',
        surfaceBg:
          'linear-gradient(165deg, rgba(46,24,14,0.94) 0%, rgba(20,10,24,0.97) 55%, rgba(7,4,12,0.99) 100%)',
        spotlight: 'rgba(251, 191, 36, 0.3)',
      };
    case 'Epic':
      return {
        label: 'EPIC',
        textClass: 'text-fuchsia-300 drop-shadow-[0_0_10px_rgba(232,121,249,0.85)]',
        borderGlow:
          'border-fuchsia-400/50 shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_26px_rgba(192,132,252,0.28)]',
        surfaceBg:
          card.type === 'attack'
            ? 'linear-gradient(165deg, rgba(48,12,26,0.94) 0%, rgba(18,6,22,0.97) 55%, rgba(7,3,12,0.99) 100%)'
            : 'linear-gradient(165deg, rgba(16,32,48,0.94) 0%, rgba(9,15,28,0.97) 55%, rgba(4,7,16,0.99) 100%)',
        spotlight: 'rgba(192, 132, 252, 0.28)',
      };
    case 'Rare':
      return {
        label: 'RARE',
        textClass: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.85)]',
        borderGlow:
          'border-cyan-400/50 shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_26px_rgba(34,211,238,0.25)]',
        surfaceBg:
          card.type === 'attack'
            ? 'linear-gradient(165deg, rgba(46,10,20,0.94) 0%, rgba(17,7,18,0.97) 55%, rgba(6,3,11,0.99) 100%)'
            : 'linear-gradient(165deg, rgba(10,30,58,0.94) 0%, rgba(7,14,34,0.97) 55%, rgba(4,7,18,0.99) 100%)',
        spotlight: 'rgba(34, 211, 238, 0.24)',
      };
    default:
      return {
        label: 'COMMON',
        textClass: 'text-slate-300',
        borderGlow:
          'border-white/20 shadow-[0_22px_48px_rgba(0,0,0,0.88)]',
        surfaceBg:
          card.type === 'attack'
            ? 'linear-gradient(165deg, rgba(34,12,18,0.94) 0%, rgba(15,7,14,0.97) 55%, rgba(7,3,10,0.99) 100%)'
            : card.type === 'guard'
              ? 'linear-gradient(165deg, rgba(14,24,42,0.94) 0%, rgba(8,13,25,0.97) 55%, rgba(4,7,14,0.99) 100%)'
              : 'linear-gradient(165deg, rgba(10,32,28,0.94) 0%, rgba(6,16,18,0.97) 55%, rgba(3,8,10,0.99) 100%)',
        spotlight: 'rgba(255, 255, 255, 0.12)',
      };
  }
}

export const Deck: React.FC<DeckProps> = ({
  isOpen,
  inventoryCards,
  activeDeckIds,
  customCategories,
  engineConfig,
  selectedCard,
  actionNotice,
  onSelectCard,
  onCloseArchive,
  onToggleEquip,
  onDismantleCard,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [scannerNotice, setScannerNotice] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const wasDraggedRef = useRef(false);

  const CARD_WIDTH_PX = 208; // Tailwind w-52 (208px)
  const COVERFLOW_STRIDE = 200;

  const slots = useMemo(
    () => resolveLoadoutSlots(inventoryCards, activeDeckIds),
    [inventoryCards, activeDeckIds]
  );

  const customCategorySlugs = useMemo(
    () => new Set(customCategories.map((c) => c.slug.toLowerCase())),
    [customCategories]
  );

  const filterTabs = useMemo(() => {
    const base = [
      { id: 'all', label: 'All' },
      { id: 'attack', label: 'Attack' },
      { id: 'guard', label: 'Defense' },
      { id: 'utility', label: 'Utility' },
      { id: 'cursed', label: 'Cursed' },
    ];
    if (inventoryCards.some((c) => c.isMonsterExclusive && !c.isCursed)) {
      base.push({ id: 'monster', label: 'Monster' });
    }
    for (const cat of customCategories) {
      base.push({ id: `cat-${cat.slug}`, label: cat.name });
    }
    return base;
  }, [customCategories, inventoryCards]);

  const filteredCards = useMemo(() => {
    if (activeFilter === 'all') return inventoryCards;
    if (activeFilter === 'cursed') return inventoryCards.filter((c) => Boolean(c.isCursed));
    if (activeFilter === 'monster') {
      return inventoryCards.filter((c) => Boolean(c.isMonsterExclusive) && !c.isCursed);
    }
    if (activeFilter.startsWith('cat-')) {
      const slug = activeFilter.slice(4).toLowerCase();
      return inventoryCards.filter(
        (c) => !c.isCursed && (c.category || '').trim().toLowerCase() === slug
      );
    }
    return inventoryCards.filter((c) => {
      if (c.isCursed) return false;
      const cat = (c.category || '').trim().toLowerCase();
      if (cat && customCategorySlugs.has(cat)) return false;
      return c.type === activeFilter;
    });
  }, [activeFilter, customCategorySlugs, inventoryCards]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSlideIndex(0);
    setDragOffsetX(0);
    wasDraggedRef.current = false;
  }, [isOpen, activeFilter, filteredCards.length]);

  const scrollToSlide = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(filteredCards.length - 1, targetIdx));
    if (clamped !== activeSlideIndex) {
      triggerHapticImpact('light');
      playSoundEffect('whoosh');
    }
    setDragOffsetX(0);
    setActiveSlideIndex(clamped);
  };

  const slotConfigs: {
    key: 'attack' | 'defense' | 'utility';
    filterId: 'attack' | 'guard' | 'utility';
    label: string;
    card: SkillCardData | null;
    activeAccent: string;
    iconClass: string;
    Icon: typeof Sword;
  }[] = [
    {
      key: 'attack',
      filterId: 'attack',
      label: 'Attack',
      card: slots.attack,
      activeAccent:
        'border-rose-400/50 shadow-[0_0_20px_rgba(244,63,94,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]',
      iconClass: 'text-rose-300',
      Icon: Sword,
    },
    {
      key: 'defense',
      filterId: 'guard',
      label: 'Defense',
      card: slots.defense,
      activeAccent:
        'border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]',
      iconClass: 'text-cyan-300',
      Icon: Shield,
    },
    {
      key: 'utility',
      filterId: 'utility',
      label: 'Utility',
      card: slots.utility,
      activeAccent:
        'border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]',
      iconClass: 'text-emerald-300',
      Icon: Zap,
    },
  ];

  const liveSelectedCard = useMemo(() => {
    if (!selectedCard) return null;
    return inventoryCards.find((c) => c.id === selectedCard.id) ?? selectedCard;
  }, [inventoryCards, selectedCard]);

  const isSelectedOwned = Boolean(
    liveSelectedCard && inventoryCards.some((c) => c.id === liveSelectedCard.id)
  );
  const isSelectedEquipped = Boolean(
    liveSelectedCard && activeDeckIds.includes(liveSelectedCard.id)
  );
  const combinedNotice = scannerNotice ?? actionNotice;

  return (
    <LayoutGroup id="stigma-deck-carousel">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[95] bg-[#0F0C29]/78 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              data-testid="stigma-archive-modal"
              className="relative w-full max-w-[440px] h-[93vh] max-h-[840px] bg-gradient-to-b from-[#0F0C29] via-[#302B63] to-[#24243E] border-2 border-white/30 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] rounded-3xl flex flex-col overflow-hidden"
            >
              {/* Ambient Cosmic Spotlight behind Carousel */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-36 bottom-12 opacity-75"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 54%, rgba(0,229,255,0.18) 0%, rgba(138,43,226,0.18) 42%, transparent 74%)',
                }}
              />

              {/* 1. HEADER */}
              <div className="relative z-10 px-3.5 pt-3 pb-2 bg-[#1A1B3A]/75 backdrop-blur-2xl border-b-2 border-white/30 flex items-center justify-between gap-2 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92, y: 2 }}
                  onClick={() => {
                    triggerHapticImpact('light');
                    setScannerNotice(null);
                    onCloseArchive();
                  }}
                  aria-label="Back from Stigma Archive"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full sc-bevel-dark text-[11px] font-bold uppercase tracking-wider text-white drop-shadow-md hover:border-[#00E5FF]/60 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </motion.button>

                <div className="text-right min-w-0">
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-white drop-shadow-md">
                    STIGMA ARCHIVE
                  </h2>
                  <p className="text-[10px] font-mono text-[#00E5FF] tabular-nums drop-shadow-md">
                    EQUIPPED {activeDeckIds.length} · VAULT {inventoryCards.length}
                  </p>
                </div>
              </div>

              {/* 2. THE STIGMA ALTAR (PREMIUM GLASSMORPHIC TOP HUD) */}
              <div className="relative z-10 px-3 pt-2.5 pb-1.5 shrink-0">
                <div
                  data-testid="stigma-altar-hud"
                  className="rounded-2xl bg-[#1A1B3A]/75 backdrop-blur-2xl border-2 border-white/30 p-2 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
                >
                  <div className="flex items-center justify-between px-1 pb-1.5">
                    <span className="text-[9px] font-black uppercase tracking-[0.22em] text-white drop-shadow-md">
                      Stigma Altar
                    </span>
                    <span className="text-[9px] font-mono text-white/75">
                      3 Core Slots
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2" data-testid="archive-loadout-slots">
                    {slotConfigs.map((slot) => {
                      const SlotIcon = slot.Icon;
                      if (!slot.card) {
                        return (
                          <motion.button
                            key={slot.key}
                            type="button"
                            whileTap={{ scale: 0.92, y: 2 }}
                            onClick={() => {
                              triggerHapticImpact('light');
                              setActiveFilter(slot.filterId);
                            }}
                            aria-label={`Empty ${slot.label} slot — filter ${slot.label.toLowerCase()} skills`}
                            data-slot-state="empty"
                            className="h-[64px] rounded-xl border border-dashed border-white/30 bg-white/5 backdrop-blur-md hover:bg-white/10 hover:border-cyan-300/60 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                          >
                            <Plus className="w-4 h-4 text-white/50" aria-hidden="true" />
                            <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
                              {slot.label}
                            </span>
                          </motion.button>
                        );
                      }

                      const slotMeta = getTcgSkillMetadata(slot.card);
                      return (
                        <motion.button
                          key={slot.key}
                          type="button"
                          whileTap={{ scale: 0.92, y: 2 }}
                          onClick={() => {
                            triggerHapticImpact('light');
                            setScannerNotice(null);
                            onSelectCard(slot.card);
                          }}
                          aria-label={`${slot.label} slot equipped: ${slot.card.name} Level ${slot.card.level ?? 1}`}
                          data-slot-state="equipped"
                          className={`relative h-[64px] rounded-xl bg-white/5 backdrop-blur-md border overflow-hidden p-1.5 flex flex-col justify-between text-left transition-transform cursor-pointer ${slot.activeAccent}`}
                        >
                          <div className="relative w-full h-8 rounded-lg overflow-hidden bg-black/75">
                            {slotMeta.artworkUrl ? (
                              <img
                                src={slotMeta.artworkUrl}
                                alt={slot.card.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <SkillVectorArt
                                motif={slotMeta.artMotif}
                                type={slot.card.type}
                                isCursed={slot.card.isCursed}
                                rarity={slot.card.rarity}
                              />
                            )}
                            <span className="absolute top-0.5 left-0.5 px-1 py-[1px] rounded bg-black/75 text-[7px] font-mono font-bold uppercase tracking-wider text-white/85 leading-none">
                              {slot.label.slice(0, 3)}
                            </span>
                            <span className="absolute top-0.5 right-0.5 px-1 py-[1px] rounded bg-black/80 text-[7.5px] font-mono font-black text-amber-300 tabular-nums leading-none">
                              Lv.{slot.card.level ?? 1}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1 px-0.5">
                            <span className="text-[9px] font-bold text-white truncate">
                              {slot.card.name}
                            </span>
                            <SlotIcon
                              className={`w-2.5 h-2.5 shrink-0 ${slot.iconClass}`}
                              aria-hidden="true"
                            />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. PILL-SHAPED FILTER TABS WITH GLOWING ACTIVE STATE */}
              <div
                role="tablist"
                aria-label="Stigma Archive filters"
                className="relative z-10 px-3 py-1 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar shrink-0"
              >
                {filterTabs.map((tab) => {
                  const selected = activeFilter === tab.id;
                  const isCursedTab = tab.id === 'cursed';
                  return (
                    <motion.button
                      key={tab.id}
                      role="tab"
                      type="button"
                      whileTap={{ scale: 0.92, y: 2 }}
                      aria-selected={selected}
                      onClick={() => {
                        triggerHapticImpact('light');
                        setActiveFilter(tab.id);
                      }}
                      className={`relative shrink-0 px-2.5 py-1.5 rounded-full text-[9.5px] font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap ${
                        selected
                          ? isCursedTab
                            ? 'bg-gradient-to-r from-[#FF3333] to-[#8A2BE2] text-white drop-shadow-md border-white/45 shadow-[0_0_18px_rgba(255,51,51,0.55),inset_0_1px_0_rgba(255,255,255,0.45)]'
                            : 'bg-gradient-to-r from-[#00E5FF] to-[#0055FF] text-white drop-shadow-md border-white/45 shadow-[0_0_18px_rgba(0,229,255,0.55),inset_0_1px_0_rgba(255,255,255,0.5)]'
                          : 'bg-[#1A1B3A]/70 backdrop-blur-xl border-white/25 text-white/80 hover:text-white hover:border-white/40'
                      }`}
                    >
                      {tab.label}
                      {selected && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full ${
                            isCursedTab
                              ? 'bg-rose-200 shadow-[0_0_8px_#FF3333]'
                              : 'bg-cyan-100 shadow-[0_0_8px_#00E5FF]'
                          }`}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {actionNotice && !liveSelectedCard && (
                <p
                  role="status"
                  className="relative z-10 mx-3 mt-1 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-semibold text-emerald-300 text-center shrink-0"
                >
                  {actionNotice}
                </p>
              )}

              {/* 4. 3D COVER-FLOW SWIPE CAROUSEL (COMPACT w-52 CARDS, ZERO CROPPING) */}
              <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center">
                {filteredCards.length === 0 ? (
                  <div className="mx-6 h-60 rounded-3xl border-2 border-dashed border-white/30 bg-white/5 backdrop-blur-2xl flex flex-col items-center justify-center text-center px-5">
                    <Sparkles className="w-6 h-6 text-cyan-300/70 mb-2" aria-hidden="true" />
                    <p className="text-sm font-bold text-white/80">
                      No stigmas in this category yet.
                    </p>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92, y: 2 }}
                      onClick={() => {
                        triggerHapticImpact('light');
                        setActiveFilter('all');
                      }}
                      className="mt-3 px-4 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-xs font-bold uppercase tracking-wider text-cyan-200 cursor-pointer"
                    >
                      Show All Cards
                    </motion.button>
                  </div>
                ) : (
                  <>
                    <div
                      className="relative w-full h-[324px] overflow-hidden flex items-center select-none touch-pan-y"
                      style={{ perspective: '1150px' }}
                    >
                      <motion.div
                        data-testid="stigma-carousel-track"
                        drag={filteredCards.length > 1 ? 'x' : false}
                        dragConstraints={{
                          left: -Math.max(0, filteredCards.length - 1) * COVERFLOW_STRIDE,
                          right: 0,
                        }}
                        dragElastic={0.18}
                        dragMomentum={false}
                        animate={{ x: -(activeSlideIndex * COVERFLOW_STRIDE) }}
                        transition={{
                          type: 'spring',
                          stiffness: 300,
                          damping: 28,
                          mass: 0.72,
                        }}
                        onDragStart={() => {
                          wasDraggedRef.current = false;
                        }}
                        onDrag={(_, info) => {
                          if (Math.abs(info.offset.x) > 8) {
                            wasDraggedRef.current = true;
                          }
                          setDragOffsetX(info.offset.x);
                        }}
                        onDragEnd={(_, info) => {
                          const nextIdx = resolveSwipeSnapIndex({
                            currentIndex: activeSlideIndex,
                            totalCount: filteredCards.length,
                            dragOffsetX: info.offset.x,
                            velocityX: info.velocity.x,
                            stridePx: COVERFLOW_STRIDE,
                          });
                          setDragOffsetX(0);
                          if (nextIdx !== activeSlideIndex) {
                            triggerHapticImpact('light');
                            playSoundEffect('whoosh');
                          }
                          setActiveSlideIndex(nextIdx);
                          window.setTimeout(() => {
                            wasDraggedRef.current = false;
                          }, 80);
                        }}
                        style={{
                          marginLeft: `calc(50% - ${CARD_WIDTH_PX / 2}px)`,
                          transformStyle: 'preserve-3d',
                        }}
                        className="flex flex-row items-center cursor-grab active:cursor-grabbing"
                      >
                        {filteredCards.map((skill, idx) => {
                          const isEquipped = activeDeckIds.includes(skill.id);
                          const isSelectedThis = liveSelectedCard?.id === skill.id;
                          const meta = getTcgSkillMetadata(skill);
                          const rarityVis = getRarityVisuals(skill);
                          const signedDistance =
                            (idx - activeSlideIndex) * COVERFLOW_STRIDE + dragOffsetX;
                          const transform = computeCarouselCardTransform(
                            signedDistance,
                            COVERFLOW_STRIDE
                          );

                          return (
                            <div
                              key={skill.id}
                              data-testid={`carousel-slide-${skill.id}`}
                              data-focused={transform.isFocused ? 'true' : 'false'}
                              data-scale={transform.scale}
                              data-opacity={transform.opacity}
                              data-rotate-y={transform.rotateY}
                              style={{
                                width: CARD_WIDTH_PX,
                                marginRight: COVERFLOW_STRIDE - CARD_WIDTH_PX,
                                zIndex: transform.zIndex,
                              }}
                              className="shrink-0 w-52 h-[304px] flex items-center justify-center"
                            >
                              <motion.button
                                type="button"
                                layoutId={
                                  isSelectedThis
                                    ? undefined
                                    : `stigma-card-shell-${skill.id}`
                                }
                                onClick={() => {
                                  if (wasDraggedRef.current) return;
                                  triggerHapticImpact('light');
                                  if (idx !== activeSlideIndex) {
                                    playSoundEffect('whoosh');
                                    setActiveSlideIndex(idx);
                                    return;
                                  }
                                  setScannerNotice(null);
                                  onSelectCard(skill);
                                }}
                                aria-label={`Inspect ${skill.name}, Level ${skill.level ?? 1}${
                                  isEquipped ? ', Equipped' : ''
                                }`}
                                data-testid={`archive-card-${skill.id}`}
                                data-card-surface="dark-glass"
                                animate={{
                                  scale: transform.scale,
                                  opacity: transform.opacity,
                                  rotateY: transform.rotateY,
                                  y: transform.translateY,
                                }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 320,
                                  damping: 28,
                                  mass: 0.7,
                                }}
                                whileTap={{ scale: transform.scale * 0.92, y: 2 }}
                                style={{
                                  background: rarityVis.surfaceBg,
                                  transformStyle: 'preserve-3d',
                                }}
                                className={`relative w-52 h-[304px] rounded-3xl border-2 p-2.5 flex flex-col justify-between text-left overflow-visible backdrop-blur-2xl cursor-pointer ${rarityVis.borderGlow}`}
                              >
                                {/* Center Focus Ambient Spotlight Underneath */}
                                {transform.isFocused && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -inset-3 rounded-[28px] blur-2xl -z-10"
                                    style={{ background: rarityVis.spotlight }}
                                  />
                                )}

                                {/* Animated Cursed Aura & Bat Swarm on Cursed Cards */}
                                {skill.isCursed && transform.isFocused && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -inset-4 z-0 overflow-visible"
                                  >
                                    <BatSilhouetteSvg className="animate-cursed-bat-1 absolute left-3 top-5 w-7 h-4 text-[#140418] drop-shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
                                    <BatSilhouetteSvg className="animate-cursed-bat-2 absolute right-3 top-7 w-7 h-4 text-[#140418] drop-shadow-[0_0_8px_rgba(192,132,252,0.95)]" />
                                  </div>
                                )}

                                {/* Top Meta Row: Rarity + Level + Equipped Indicator */}
                                <div className="relative z-10 flex items-center justify-between gap-1.5">
                                  <span
                                    className={`font-mono text-[9px] font-black uppercase tracking-[0.14em] truncate ${rarityVis.textClass}`}
                                  >
                                    {rarityVis.label}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {isEquipped && (
                                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 font-mono text-[8.5px] font-black text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.4)]">
                                        [E]
                                      </span>
                                    )}
                                    <span className="px-1.5 py-0.5 rounded-full bg-white/10 border border-white/20 font-mono text-[9px] font-black text-amber-300 tabular-nums">
                                      Lv.{skill.level ?? 1}
                                    </span>
                                  </div>
                                </div>

                                {/* Center Artwork Window */}
                                <div className="relative z-10 w-full h-32 rounded-2xl overflow-hidden bg-black/80 shadow-[inset_0_4px_16px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.14)] my-1.5">
                                  {meta.artworkUrl ? (
                                    <img
                                      src={meta.artworkUrl}
                                      alt={skill.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <SkillVectorArt
                                      motif={meta.artMotif}
                                      type={skill.type}
                                      isCursed={skill.isCursed}
                                      rarity={skill.rarity}
                                    />
                                  )}
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-white/5"
                                  />
                                  <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded-full bg-black/75 border border-white/20 font-mono text-[8px] font-bold uppercase tracking-wider text-white/90">
                                    {skill.type.toUpperCase()}
                                  </span>
                                  {typeof skill.cost === 'number' && (
                                    <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded-full bg-black/75 border border-cyan-300/40 font-mono text-[9px] font-black text-cyan-200 tabular-nums">
                                      COST {skill.cost}
                                    </span>
                                  )}
                                </div>

                                {/* Bottom Readable Info Glass Box */}
                                <div className="relative z-10 flex-1 rounded-2xl bg-[#1A1B3A]/75 border border-white/20 border-t-white/35 p-2.5 flex flex-col justify-between">
                                  <div>
                                    <h3 className="text-sm font-black tracking-wide text-white drop-shadow-md truncate">
                                      {skill.name}
                                    </h3>
                                    <p
                                      className={`mt-0.5 text-[11px] font-extrabold truncate ${
                                        skill.type === 'attack'
                                          ? 'text-rose-300'
                                          : skill.type === 'guard'
                                            ? 'text-cyan-300'
                                            : 'text-emerald-300'
                                      }`}
                                    >
                                      {skill.effect}
                                    </p>
                                  </div>
                                  <p className="text-[10px] text-white/70 leading-snug line-clamp-2 mt-1">
                                    {skill.isCursed
                                      ? skill.cursePenaltyText ??
                                        'Forbidden single-use relic with recoil penalty.'
                                      : skill.lore ||
                                        skill.buffDescription ||
                                        'Tap to open Holographic Scanner.'}
                                  </p>
                                </div>
                              </motion.button>
                            </div>
                          );
                        })}
                      </motion.div>
                    </div>

                    {/* Carousel Navigation Controls & Dot Indicators */}
                    <div className="relative z-10 px-4 pb-2.5 flex items-center justify-between gap-2 shrink-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92, y: 2 }}
                        onClick={() => scrollToSlide(activeSlideIndex - 1)}
                        disabled={activeSlideIndex <= 0}
                        aria-label="Previous skill card"
                        className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center text-white/85 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </motion.button>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                        {filteredCards.map((c, dotIdx) => {
                          const active = dotIdx === activeSlideIndex;
                          return (
                            <motion.button
                              key={`dot-${c.id}`}
                              type="button"
                              whileTap={{ scale: 0.92, y: 2 }}
                              onClick={() => scrollToSlide(dotIdx)}
                              aria-label={`Jump to ${c.name}`}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                active
                                  ? 'w-5 bg-cyan-300 shadow-[0_0_8px_#67e8f9]'
                                  : 'w-1.5 bg-white/25 hover:bg-white/50'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92, y: 2 }}
                        onClick={() => scrollToSlide(activeSlideIndex + 1)}
                        disabled={activeSlideIndex >= filteredCards.length - 1}
                        aria-label="Next skill card"
                        className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center text-white/85 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </motion.button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. HOLOGRAPHIC SCANNER INSPECT OVERLAY (SMOOTH SHARED-ELEMENT LAYOUT ZOOM) */}
      <AnimatePresence>
        {liveSelectedCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            data-testid="holographic-scanner-overlay"
            className="fixed inset-0 z-[135] bg-[#0F0C29]/85 backdrop-blur-md flex items-center justify-center p-3 overflow-y-auto"
            onClick={() => {
              triggerHapticImpact('light');
              setScannerNotice(null);
              onSelectCard(null);
            }}
          >
            <motion.div
              layoutId={
                isOpen
                  ? `stigma-card-shell-${liveSelectedCard.id}`
                  : undefined
              }
              initial={isOpen ? undefined : { scale: 0.88, opacity: 0, y: 12 }}
              animate={isOpen ? undefined : { scale: 1, opacity: 1, y: 0 }}
              exit={isOpen ? undefined : { scale: 0.92, opacity: 0, y: 12 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[408px] rounded-3xl bg-[#1A1B3A]/75 backdrop-blur-2xl border-2 border-white/30 p-4 text-white shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
            >
              {/* Subtle Holographic Scanlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(34,211,238,0.14) 0px, rgba(34,211,238,0.14) 1px, transparent 1px, transparent 4px)',
                }}
              />

              {/* Top Scanner Header */}
              <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92, y: 2 }}
                  onClick={() => {
                    triggerHapticImpact('light');
                    setScannerNotice(null);
                    onSelectCard(null);
                  }}
                  aria-label="Close Holographic Scanner"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full sc-bevel-dark text-[11px] font-bold uppercase tracking-wider text-white hover:border-cyan-300/60 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </motion.button>
                <span className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]">
                  HOLOGRAPHIC SCANNER
                </span>
              </div>

              {/* Centerpiece: Sharp Card + Floating Glowing Stats Beside Card */}
              <div className="relative z-10 grid grid-cols-[auto_1fr] gap-3.5 items-center my-2">
                <div className="relative z-10 flex items-center justify-center py-2 pl-1">
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-2 rounded-2xl blur-lg opacity-55 ${
                      liveSelectedCard.isCursed
                        ? 'bg-rose-500/35'
                        : 'bg-cyan-400/25'
                    }`}
                  />
                  <div className="relative">
                    <SkillCard
                      skill={liveSelectedCard}
                      interactiveMode="showcase"
                      showReflection={false}
                    />
                  </div>
                </div>

                {/* Floating Glowing Readout Beside Card */}
                <div className="relative z-20 min-w-0 space-y-2.5 text-left">
                  <div>
                    <p className="font-mono text-[9px] font-black uppercase tracking-[0.16em] text-cyan-300">
                      {liveSelectedCard.isCursed
                        ? 'CURSED · 1X RELIC'
                        : `${(liveSelectedCard.rarity ?? 'Common').toUpperCase()} · ${liveSelectedCard.type.toUpperCase()}`}
                    </p>
                    <h3 className="text-base font-black uppercase tracking-wide text-white drop-shadow-md leading-tight mt-0.5">
                      {liveSelectedCard.name}
                    </h3>
                    <span className="font-mono text-[11px] font-bold text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.75)]">
                      Lv.{liveSelectedCard.level ?? 1} · {liveSelectedCard.xp ?? 0}/
                      {engineConfig.skillXpPerLevel} XP
                    </span>
                  </div>

                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">
                      {liveSelectedCard.type === 'guard'
                        ? 'AEGIS OUTPUT'
                        : liveSelectedCard.type === 'utility'
                          ? 'SURGE BOOST'
                          : 'DMG OUTPUT'}
                    </span>
                    <p
                      className={`text-sm font-black tracking-wide drop-shadow-[0_0_10px_rgba(34,211,238,0.55)] ${
                        liveSelectedCard.type === 'attack'
                          ? 'text-rose-300'
                          : liveSelectedCard.type === 'guard'
                            ? 'text-cyan-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {liveSelectedCard.effect}
                    </p>
                  </div>

                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">
                      PENALTIES
                    </span>
                    <p
                      className={`text-[11px] font-semibold leading-snug ${
                        liveSelectedCard.isCursed
                          ? 'text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                          : 'text-cyan-100/75'
                      }`}
                    >
                      {liveSelectedCard.isCursed
                        ? liveSelectedCard.cursePenaltyText ??
                          'Self-backlash on cast · Single use per battle.'
                        : 'None · Clean Star Stream Stigma'}
                    </p>
                  </div>

                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">
                      LORE
                    </span>
                    <p className="text-[11px] text-white/80 leading-snug line-clamp-3">
                      {liveSelectedCard.lore ||
                        liveSelectedCard.buffDescription ||
                        liveSelectedCard.mathBreakdown ||
                        'A manifested fable etched into obsidian glass for scenario combat.'}
                    </p>
                  </div>
                </div>
              </div>

              {combinedNotice && (
                <p
                  role="status"
                  className="relative z-10 mt-2 text-center font-mono text-[11px] font-bold text-emerald-300"
                >
                  {combinedNotice}
                </p>
              )}

              {/* Action Buttons: [ EQUIP ] and [ DISMANTLE ] */}
              <div className="relative z-10 mt-4 grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92, y: 2 }}
                  onClick={() => {
                    triggerHapticImpact('light');
                    if (!isSelectedEquipped) {
                      playSoundEffect('chime');
                    }
                    setScannerNotice(null);
                    onToggleEquip(liveSelectedCard);
                  }}
                  className={`py-2.5 rounded-xl font-mono text-xs font-black uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                    isSelectedEquipped
                      ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.3)] hover:bg-emerald-500/30'
                      : 'bg-cyan-500/20 border-cyan-400/75 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.3)] hover:bg-cyan-500/30'
                  }`}
                >
                  {isSelectedEquipped ? '[ UNEQUIP ]' : '[ EQUIP ]'}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92, y: 2 }}
                  disabled={!isSelectedOwned}
                  onClick={() => {
                    triggerHapticImpact('light');
                    const res = onDismantleCard(liveSelectedCard.id);
                    if (res.ok) {
                      setScannerNotice(null);
                      onSelectCard(null);
                    } else {
                      setScannerNotice(res.message);
                    }
                  }}
                  title={`Dismantle for +${getDismantleCoinValue(liveSelectedCard)} Coins`}
                  className="py-2.5 rounded-xl font-mono text-xs font-black uppercase tracking-[0.14em] border border-rose-500/65 bg-rose-500/15 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.25)] hover:bg-rose-500/25 disabled:opacity-40 cursor-pointer"
                >
                  [ DISMANTLE ]
                </motion.button>
              </div>
              {isSelectedOwned && (
                <p className="relative z-10 mt-1.5 text-center font-mono text-[9px] text-amber-300/75">
                  Dismantle Yield: +{getDismantleCoinValue(liveSelectedCard)} Star Stream Coins
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
};
