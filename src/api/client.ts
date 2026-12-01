import {
  BattleResultResponse,
  BuyListingResponse,
  MarketListing,
  PlayerProfile,
  SkillCardData,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

// Session token held exclusively in memory (never localStorage)
let sessionToken: string | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getTelegramInitData(): string {
  const tg = (
    window as unknown as {
      Telegram?: { WebApp?: { initData?: string; ready?: () => void } };
    }
  ).Telegram?.WebApp;

  if (tg?.ready) {
    tg.ready();
  }
  return tg?.initData || '';
}

export function hasSessionToken(): boolean {
  return Boolean(sessionToken);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    throw new ApiError(
      payload?.error || `Request failed (${response.status})`,
      response.status,
      payload?.code
    );
  }

  if (!payload || typeof payload !== 'object') {
    throw new ApiError(
      'Backend API returned a non-JSON response',
      502,
      'INVALID_API_RESPONSE'
    );
  }

  return payload as T;
}

export interface LoginResponse {
  token: string;
  player: PlayerProfile;
  cards: (SkillCardData & { isInDeck?: boolean })[];
}

export async function loginPlayer(
  initData = getTelegramInitData()
): Promise<LoginResponse> {
  const data = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ initData }),
  });
  if (!data?.token || !data?.player || typeof data.player.id !== 'string') {
    throw new ApiError(
      'Invalid authentication payload from server',
      502,
      'INVALID_LOGIN_PAYLOAD'
    );
  }
  sessionToken = data.token;
  return {
    token: data.token,
    player: data.player,
    cards: Array.isArray(data.cards) ? data.cards : [],
  };
}

export async function reportBattleResult(params: {
  winnerId: string;
  loserId: string;
  xpEarned: number;
  coinsEarned: number;
}): Promise<BattleResultResponse> {
  return apiRequest<BattleResultResponse>('/api/battle/result', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function getMarketListings(): Promise<MarketListing[]> {
  const data = await apiRequest<{ listings?: MarketListing[] }>(
    '/api/market/listings'
  );
  return Array.isArray(data.listings) ? data.listings : [];
}

export async function buyMarketListing(
  listingId: string
): Promise<BuyListingResponse> {
  return apiRequest<BuyListingResponse>('/api/market/buy', {
    method: 'POST',
    body: JSON.stringify({ listingId }),
  });
}

export async function toggleDeckCardApi(
  cardId: string,
  isInDeck: boolean
): Promise<SkillCardData> {
  const data = await apiRequest<{ card: SkillCardData }>(
    '/api/cards/toggle-deck',
    {
      method: 'POST',
      body: JSON.stringify({ cardId, isInDeck }),
    }
  );
  return data.card;
}

export async function openPackApi(): Promise<SkillCardData[]> {
  const data = await apiRequest<{ cards: SkillCardData[] }>(
    '/api/cards/open-pack',
    {
      method: 'POST',
    }
  );
  return data.cards;
}
