import { SkillCardData } from '../types';

export type RarityTier = 'Common' | 'Rare' | 'Epic' | 'Mythic';

export interface RarityFXProfile {
  tier: RarityTier;
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  badgeClassName: string;
  particleCount: number;
  rayOpacity: number;
}

export interface CardEruptionVector {
  originX: number;
  originY: number;
  apexY: number;
  finalY: number;
  finalRotate: number;
  finalScale: number;
  delay: number;
}

export interface PeelMetrics {
  progress: number;
  isTriggered: boolean;
  flapCurlAngle: number;
  flapLiftY: number;
  seamGlow: number;
  mouthOpenRatio: number;
}

const RARITY_ORDER: Record<RarityTier, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Mythic: 3,
};

const RARITY_PROFILES: Record<RarityTier, RarityFXProfile> = {
  Common: {
    tier: 'Common',
    primaryColor: '#34d399',
    secondaryColor: '#e4e4e7',
    glowRgba: 'rgba(52, 211, 153, 0.55)',
    badgeClassName: 'text-emerald-300 border-emerald-400/40 bg-emerald-950/60',
    particleCount: 28,
    rayOpacity: 0.45,
  },
  Rare: {
    tier: 'Rare',
    primaryColor: '#38bdf8',
    secondaryColor: '#bae6fd',
    glowRgba: 'rgba(56, 189, 248, 0.65)',
    badgeClassName: 'text-sky-300 border-sky-400/45 bg-sky-950/65',
    particleCount: 36,
    rayOpacity: 0.6,
  },
  Epic: {
    tier: 'Epic',
    primaryColor: '#c084fc',
    secondaryColor: '#22d3ee',
    glowRgba: 'rgba(192, 132, 252, 0.72)',
    badgeClassName: 'text-fuchsia-300 border-fuchsia-400/50 bg-fuchsia-950/65',
    particleCount: 46,
    rayOpacity: 0.75,
  },
  Mythic: {
    tier: 'Mythic',
    primaryColor: '#fbbf24',
    secondaryColor: '#ef4444',
    glowRgba: 'rgba(251, 191, 36, 0.85)',
    badgeClassName: 'text-amber-300 border-amber-400/65 bg-amber-950/70',
    particleCount: 60,
    rayOpacity: 0.92,
  },
};

export function normalizeRarity(rarity?: string): RarityTier {
  if (
    rarity === 'Common' ||
    rarity === 'Rare' ||
    rarity === 'Epic' ||
    rarity === 'Mythic'
  ) {
    return rarity;
  }
  return 'Rare';
}

export function getHighestRarity(cards: SkillCardData[]): RarityTier {
  if (cards.length === 0) return 'Rare';
  let best: RarityTier = 'Common';
  for (const card of cards) {
    const tier = normalizeRarity(card.rarity);
    if (RARITY_ORDER[tier] > RARITY_ORDER[best]) {
      best = tier;
    }
  }
  return best;
}

export function getRarityFXProfile(rarity?: string): RarityFXProfile {
  return RARITY_PROFILES[normalizeRarity(rarity)];
}

export function hasHighRarityPull(cards: SkillCardData[]): boolean {
  const best = getHighestRarity(cards);
  return best === 'Epic' || best === 'Mythic';
}

export function getCardEruptionVectors(
  index: number,
  total: number
): CardEruptionVector {
  const safeTotal = Math.max(1, total);
  const center = (safeTotal - 1) / 2;
  const distFromCenter = index - center;
  const isCenter = Math.abs(distFromCenter) < 0.25;

  return {
    originX: -distFromCenter * 84,
    originY: 165,
    apexY: isCenter ? -64 : -48,
    finalY: isCenter ? -10 : 6,
    finalRotate: distFromCenter * 7,
    finalScale: isCenter ? 0.86 : 0.78,
    delay: index * 0.15,
  };
}

export function computePeelMetrics(rawProgress: number): PeelMetrics {
  const progress = Math.max(0, Math.min(1, rawProgress));
  return {
    progress,
    isTriggered: progress >= 0.42,
    flapCurlAngle: progress === 0 ? 0 : -progress * 135,
    flapLiftY: progress === 0 ? 0 : -progress * 48,
    seamGlow: 0.25 + progress * 0.75,
    mouthOpenRatio: Math.min(1, progress * 1.35),
  };
}
