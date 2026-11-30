import express from 'express';
import { isSupabaseConfigured, supabase } from './supabase.js';
import {
  requireAuth,
  signSessionToken,
  verifyTelegramInitData,
} from './auth.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const STARTER_CARD_SEEDS = [
  {
    name: 'Breaker Cleave',
    type: 'attack',
    is_in_deck: true,
    stats: {
      cost: 2,
      effect: '+5 DMG next hit',
      rarity: 'Rare',
      bonusDamage: 5,
      lore: 'An abyssal overhead arc forged in the first scenario. It shears straight through trembling iron stances.',
      mathBreakdown:
        'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 5). Halved if enemy Guards.',
    },
  },
  {
    name: 'Tidal Surge',
    type: 'utility',
    is_in_deck: true,
    stats: {
      cost: 1,
      effect: '+4 Power boost',
      rarity: 'Common',
      bonusDamage: 4,
      lore: 'Channeled currents from the deep channel accelerate every swing with relentless hydrostatic pressure.',
      mathBreakdown: 'Power Buff = +4 flat Attack DMG added to this turn’s Strike formula.',
    },
  },
  {
    name: 'Iron Bulwark',
    type: 'guard',
    is_in_deck: true,
    stats: {
      cost: 1,
      effect: 'Block +6 DMG',
      rarity: 'Common',
      bonusBlock: 6,
      lore: 'Condensed dark-steel aura anchors the contender’s footing against lethal ambush strikes.',
      mathBreakdown: 'Guard Mitigation = max(2, floor(Incoming DMG / 2) - 6).',
    },
  },
  {
    name: 'Crimson Slash',
    type: 'attack',
    is_in_deck: true,
    stats: {
      cost: 2,
      effect: '+5 DMG next hit',
      rarity: 'Rare',
      bonusDamage: 5,
      lore: 'A high-velocity crimson crescent favored by vanguard duelists inside the Star Stream.',
      mathBreakdown: 'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 5).',
    },
  },
  {
    name: 'Abyssal Ward',
    type: 'guard',
    is_in_deck: true,
    stats: {
      cost: 1,
      effect: 'Block +6 DMG',
      rarity: 'Rare',
      bonusBlock: 6,
      lore: 'A glyph-etched barrier woven from constellation ether that absorbs shockwaves upon impact.',
      mathBreakdown: 'Guard Mitigation = max(2, floor(Incoming DMG / 2) - 6).',
    },
  },
  {
    name: 'Soul Overdrive',
    type: 'utility',
    is_in_deck: true,
    stats: {
      cost: 1,
      effect: '+4 Power boost',
      rarity: 'Epic',
      bonusDamage: 4,
      lore: 'Temporarily uncaps neural limiters, surging raw narrative probability into your weapon arm.',
      mathBreakdown: 'Power Buff = +4 flat Attack DMG added directly to Base Strike.',
    },
  },
  {
    name: 'Riptide Edge',
    type: 'attack',
    is_in_deck: true,
    stats: {
      cost: 2,
      effect: '+5 DMG next hit',
      rarity: 'Common',
      bonusDamage: 5,
      lore: 'A serrated twin-arc thrust engineered to punish reckless offense during open clashes.',
      mathBreakdown: 'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 5).',
    },
  },
];

const PACK_CARD_SEEDS = [
  {
    name: 'Black Flame Burst',
    type: 'attack',
    stats: {
      cost: 3,
      effect: '+8 DMG next hit',
      rarity: 'Mythic',
      bonusDamage: 8,
      lore: 'Abyssal Black Flame Dragon stigma condensed into a single catastrophic blade eruption.',
      mathBreakdown: 'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 8).',
    },
  },
  {
    name: 'Fourth Wall Aegis',
    type: 'guard',
    stats: {
      cost: 2,
      effect: 'Block +9 DMG',
      rarity: 'Mythic',
      bonusBlock: 9,
      lore: 'An impenetrable narrative membrane that turns lethal blows into distant ink scratches.',
      mathBreakdown: 'Guard Mitigation = max(2, floor(Incoming DMG / 2) - 9).',
    },
  },
  {
    name: 'Electrification',
    type: 'utility',
    stats: {
      cost: 2,
      effect: '+6 Power boost',
      rarity: 'Epic',
      bonusDamage: 6,
      lore: 'Pure azure lightning courses through every meridian, turning a single lunge into thunder.',
      mathBreakdown: 'Power Buff = +6 flat Attack DMG added to Base Strike.',
    },
  },
  {
    name: 'Way of the Wind',
    type: 'attack',
    stats: {
      cost: 1,
      effect: '+5 DMG next hit',
      rarity: 'Rare',
      bonusDamage: 5,
      lore: 'Compression of swirling gales around the blade tip for razor-thin vacuum slashes.',
      mathBreakdown: 'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 5).',
    },
  },
  {
    name: 'Aegis of Judgment',
    type: 'guard',
    stats: {
      cost: 1,
      effect: 'Block +7 DMG',
      rarity: 'Epic',
      bonusBlock: 7,
      lore: 'A radiant scales sigil that weighs hostile intent and dulls incoming blades.',
      mathBreakdown: 'Guard Mitigation = max(2, floor(Incoming DMG / 2) - 7).',
    },
  },
  {
    name: 'Phantom Fang',
    type: 'attack',
    stats: {
      cost: 2,
      effect: '+7 DMG next hit',
      rarity: 'Epic',
      bonusDamage: 7,
      lore: 'Spectral teeth snap shut along the trajectory of your blade after the primary feint.',
      mathBreakdown: 'Strike DMG = max(8, round(STR × 0.24 - Enemy VIT × 0.06) + 7).',
    },
  },
];

function requireSupabase(res) {
  if (!isSupabaseConfigured || !supabase) {
    res.status(503).json({
      error:
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return false;
  }
  return true;
}

function mapCardRow(row) {
  const stats = row.stats || {};
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    cost: typeof stats.cost === 'number' ? stats.cost : 1,
    effect: stats.effect || '+4 Power boost',
    rarity: stats.rarity || 'Common',
    lore: stats.lore,
    mathBreakdown: stats.mathBreakdown,
    bonusDamage: stats.bonusDamage,
    bonusBlock: stats.bonusBlock,
    isInDeck: Boolean(row.is_in_deck),
  };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supabaseConfigured: isSupabaseConfigured,
    });
  });

  /**
   * POST /api/auth/login
   * Verifies Telegram initData HMAC-SHA256 signature (when TELEGRAM_BOT_TOKEN is configured),
   * upserts or fetches the player profile in Supabase, seeds starter cards if empty, and issues a Bearer session token.
   */
  app.post('/api/auth/login', async (req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const { initData = '', devTelegramId, devUsername } = req.body || {};
      const botToken = process.env.TELEGRAM_BOT_TOKEN || '';

      let telegramId;
      let username;

      if (botToken) {
        const verified = verifyTelegramInitData(initData, botToken);
        if (!verified.valid) {
          return res.status(401).json({ error: verified.error });
        }
        telegramId = verified.telegramId;
        username = verified.username;
      } else {
        // Preview/local testing mode when TELEGRAM_BOT_TOKEN is not yet configured
        if (typeof initData === 'string' && initData.includes('user=')) {
          try {
            const params = new URLSearchParams(initData);
            const parsedUser = JSON.parse(params.get('user') || '{}');
            if (parsedUser.id) {
              telegramId = String(parsedUser.id);
              username = parsedUser.username || parsedUser.first_name || 'Abyssal_Kaelen';
            }
          } catch {
            // Fall through to dev handle
          }
        }
        if (!telegramId) {
          telegramId =
            typeof devTelegramId === 'string' && devTelegramId.trim()
              ? devTelegramId.trim().slice(0, 64)
              : 'tg-preview-kaelen';
          username =
            typeof devUsername === 'string' && devUsername.trim()
              ? devUsername.trim().slice(0, 32)
              : 'Abyssal_Kaelen';
        }
      }

      const { data: existingPlayer, error: findError } = await supabase
        .from('players')
        .select('*')
        .eq('telegram_id', telegramId)
        .maybeSingle();

      if (findError) {
        throw findError;
      }

      let player = existingPlayer;
      if (!player) {
        const { data: insertedPlayer, error: insertError } = await supabase
          .from('players')
          .insert({
            telegram_id: telegramId,
            username,
            level: 4,
            coins: 1200,
            xp: 420,
            wins: 0,
            losses: 0,
          })
          .select('*')
          .single();

        if (insertError) {
          throw insertError;
        }
        player = insertedPlayer;
      }

      const { data: existingCards, error: cardsError } = await supabase
        .from('cards')
        .select('*')
        .eq('owner_id', player.id)
        .order('created_at', { ascending: true });

      if (cardsError) {
        throw cardsError;
      }

      let cards = existingCards || [];
      if (cards.length === 0) {
        const seedRows = STARTER_CARD_SEEDS.map((card) => ({
          owner_id: player.id,
          name: card.name,
          type: card.type,
          stats: card.stats,
          is_in_deck: card.is_in_deck,
        }));
        const { data: seededCards, error: seedError } = await supabase
          .from('cards')
          .insert(seedRows)
          .select('*');

        if (seedError) {
          throw seedError;
        }
        cards = seededCards || [];
      }

      const token = signSessionToken({
        playerId: player.id,
        telegramId: player.telegram_id,
      });

      return res.json({
        token,
        player,
        cards: cards.map(mapCardRow),
      });
    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Authentication failed' });
    }
  });

  /**
   * POST /api/battle/result
   * Records match outcome, deducts 5% Dokkaebi Tax from coins earned, updates XP/Level/Wins/Losses.
   */
  app.post('/api/battle/result', requireAuth, async (req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const { winnerId, loserId, xpEarned, coinsEarned } = req.body || {};
      const actorId = req.auth.playerId;

      if (
        typeof winnerId !== 'string' ||
        typeof loserId !== 'string' ||
        (winnerId !== actorId && loserId !== actorId)
      ) {
        return res.status(403).json({ error: 'Battle participant mismatch' });
      }

      const safeXp = Math.max(0, Math.min(2000, Math.floor(Number(xpEarned) || 0)));
      const safeGrossCoins = Math.max(
        0,
        Math.min(10000, Math.floor(Number(coinsEarned) || 0))
      );

      // Dokkaebi 5% Channel Tax on battle rewards
      const dokkaebiTax = Math.floor(safeGrossCoins * 0.05);
      const netCoins = safeGrossCoins - dokkaebiTax;

      const didActorWin = winnerId === actorId;

      const { data: actorPlayer, error: fetchError } = await supabase
        .from('players')
        .select('*')
        .eq('id', actorId)
        .single();

      if (fetchError || !actorPlayer) {
        return res.status(404).json({ error: 'Player record not found' });
      }

      const totalXp = actorPlayer.xp + safeXp;
      const levelsGained = Math.floor(totalXp / 500);
      const nextXp = totalXp % 500;
      const nextLevel = actorPlayer.level + levelsGained;

      const { data: updatedActor, error: updateError } = await supabase
        .from('players')
        .update({
          coins: actorPlayer.coins + netCoins,
          xp: nextXp,
          level: nextLevel,
          wins: actorPlayer.wins + (didActorWin ? 1 : 0),
          losses: actorPlayer.losses + (didActorWin ? 0 : 1),
          updated_at: new Date().toISOString(),
        })
        .eq('id', actorId)
        .select('*')
        .single();

      if (updateError) {
        throw updateError;
      }

      // If opponent is also a real player UUID in Supabase, update their counter too
      const otherId = didActorWin ? loserId : winnerId;
      if (UUID_REGEX.test(otherId) && otherId !== actorId) {
        const { data: otherPlayer } = await supabase
          .from('players')
          .select('id, wins, losses')
          .eq('id', otherId)
          .maybeSingle();

        if (otherPlayer) {
          await supabase
            .from('players')
            .update({
              wins: otherPlayer.wins + (didActorWin ? 0 : 1),
              losses: otherPlayer.losses + (didActorWin ? 1 : 0),
              updated_at: new Date().toISOString(),
            })
            .eq('id', otherId);
        }
      }

      return res.json({
        player: updatedActor,
        grossCoins: safeGrossCoins,
        taxDeducted: dokkaebiTax,
        netCoins,
        xpAwarded: safeXp,
        leveledUp: levelsGained > 0,
      });
    } catch (err) {
      console.error('Battle result error:', err);
      return res.status(500).json({ error: 'Failed to save battle result' });
    }
  });

  /**
   * GET /api/market/listings
   * Returns active card listings with card stats and seller username.
   */
  app.get('/api/market/listings', async (_req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const { data, error } = await supabase
        .from('market_listings')
        .select(
          `
          id,
          price,
          status,
          seller_id,
          card_id,
          created_at,
          seller:players!market_listings_seller_id_fkey (id, username),
          card:cards!market_listings_card_id_fkey (id, name, type, stats)
        `
        )
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      const listings = (data || [])
        .filter((item) => item.card)
        .map((item) => ({
          id: item.id,
          price: item.price,
          status: item.status,
          sellerId: item.seller_id,
          seller: item.seller?.username || 'Contender',
          card: mapCardRow(item.card),
        }));

      return res.json({ listings });
    } catch (err) {
      console.error('Market listings error:', err);
      return res.status(500).json({ error: 'Failed to load market listings' });
    }
  });

  /**
   * POST /api/market/buy
   * Handles transfer of coins (with 5% Dokkaebi Tax) and card ownership atomically.
   */
  app.post('/api/market/buy', requireAuth, async (req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const { listingId } = req.body || {};
      const buyerId = req.auth.playerId;

      if (typeof listingId !== 'string' || !UUID_REGEX.test(listingId)) {
        return res.status(400).json({ error: 'Valid listingId UUID is required' });
      }

      // Attempt atomic RPC first
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        'execute_market_purchase',
        {
          p_listing_id: listingId,
          p_buyer_id: buyerId,
        }
      );

      if (!rpcError && rpcResult) {
        const [{ data: buyer }, { data: purchasedCard }] = await Promise.all([
          supabase.from('players').select('*').eq('id', buyerId).single(),
          supabase.from('cards').select('*').eq('id', rpcResult.cardId).single(),
        ]);

        return res.json({
          purchase: rpcResult,
          player: buyer,
          card: purchasedCard ? mapCardRow(purchasedCard) : null,
        });
      }

      // Clean validation error mapping from RPC
      if (rpcError && rpcError.message && !rpcError.message.includes('function')) {
        return res.status(400).json({ error: rpcError.message });
      }

      // Fallback sequential path if RPC function has not been installed in SQL Editor yet
      const { data: listing, error: listingErr } = await supabase
        .from('market_listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (listingErr || !listing || listing.status !== 'active') {
        return res.status(404).json({ error: 'Active listing not found' });
      }
      if (listing.seller_id === buyerId) {
        return res.status(400).json({ error: 'Cannot buy your own listing' });
      }

      const { data: buyer } = await supabase
        .from('players')
        .select('*')
        .eq('id', buyerId)
        .single();

      if (!buyer || buyer.coins < listing.price) {
        return res.status(400).json({ error: 'Insufficient coins' });
      }

      const taxDeducted = Math.floor(listing.price * 0.05);
      const sellerPayout = listing.price - taxDeducted;

      const { data: updatedListing, error: claimErr } = await supabase
        .from('market_listings')
        .update({ status: 'sold' })
        .eq('id', listingId)
        .eq('status', 'active')
        .select('*')
        .maybeSingle();

      if (claimErr || !updatedListing) {
        return res.status(409).json({ error: 'Listing already sold' });
      }

      const { data: updatedBuyer, error: debitErr } = await supabase
        .from('players')
        .update({
          coins: buyer.coins - listing.price,
          updated_at: new Date().toISOString(),
        })
        .eq('id', buyerId)
        .gte('coins', listing.price)
        .select('*')
        .maybeSingle();

      if (debitErr || !updatedBuyer) {
        await supabase
          .from('market_listings')
          .update({ status: 'active' })
          .eq('id', listingId);
        return res.status(400).json({ error: 'Insufficient coins' });
      }

      const { data: seller } = await supabase
        .from('players')
        .select('id, coins')
        .eq('id', listing.seller_id)
        .single();

      if (seller) {
        await supabase
          .from('players')
          .update({
            coins: seller.coins + sellerPayout,
            updated_at: new Date().toISOString(),
          })
          .eq('id', seller.id);
      }

      const { data: transferredCard } = await supabase
        .from('cards')
        .update({ owner_id: buyerId, is_in_deck: false })
        .eq('id', listing.card_id)
        .select('*')
        .single();

      return res.json({
        purchase: {
          listingId,
          cardId: listing.card_id,
          price: listing.price,
          taxDeducted,
          sellerPayout,
          buyerCoinsRemaining: updatedBuyer?.coins ?? buyer.coins - listing.price,
        },
        player: updatedBuyer,
        card: transferredCard ? mapCardRow(transferredCard) : null,
      });
    } catch (err) {
      console.error('Market buy error:', err);
      return res.status(500).json({ error: 'Purchase failed' });
    }
  });

  /**
   * POST /api/cards/toggle-deck
   * Persists Set in Deck changes for an owned card.
   */
  app.post('/api/cards/toggle-deck', requireAuth, async (req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const { cardId, isInDeck } = req.body || {};
      if (typeof cardId !== 'string' || !UUID_REGEX.test(cardId)) {
        return res.status(400).json({ error: 'Valid cardId UUID is required' });
      }

      const { data, error } = await supabase
        .from('cards')
        .update({ is_in_deck: Boolean(isInDeck) })
        .eq('id', cardId)
        .eq('owner_id', req.auth.playerId)
        .select('*')
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Owned card not found' });
      }

      return res.json({ card: mapCardRow(data) });
    } catch (err) {
      console.error('Toggle deck error:', err);
      return res.status(500).json({ error: 'Failed to update deck assignment' });
    }
  });

  /**
   * POST /api/cards/open-pack
   * Generates and persists 3 Dokkaebi Bag pack cards into Supabase for the authenticated player.
   */
  app.post('/api/cards/open-pack', requireAuth, async (req, res) => {
    if (!requireSupabase(res)) return;

    try {
      const pulledRows = Array.from({ length: 3 }).map(() => {
        const template =
          PACK_CARD_SEEDS[Math.floor(Math.random() * PACK_CARD_SEEDS.length)];
        return {
          owner_id: req.auth.playerId,
          name: template.name,
          type: template.type,
          stats: template.stats,
          is_in_deck: false,
        };
      });

      const { data, error } = await supabase
        .from('cards')
        .insert(pulledRows)
        .select('*');

      if (error) {
        throw error;
      }

      return res.json({ cards: (data || []).map(mapCardRow) });
    } catch (err) {
      console.error('Open pack error:', err);
      return res.status(500).json({ error: 'Failed to open Dokkaebi Bag' });
    }
  });

  return app;
}
