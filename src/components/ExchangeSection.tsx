import React, { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gift,
  Handshake,
  RefreshCw,
  Tag,
} from 'lucide-react';
import {
  GiftRecord,
  MarketListing,
  SkillCardData,
} from '../types';
import { calculateMarketFee } from '../utils/marketEconomy';

interface ExchangeSectionProps {
  coins: number;
  marketFeeRate: number;
  inventoryCards: SkillCardData[];
  marketListings: MarketListing[];
  recentGifts: GiftRecord[];
  isLoadingListings: boolean;
  buyingListingId: string | null;
  marketNotice: string | null;
  allyNames: string[];
  onBack: () => void;
  onRefreshListings: () => void;
  onBuyListing: (listingId: string) => void;
  onNegotiateListing: (listingId: string, offerPrice: number) => void;
  onAcceptIncomingOffer: (listingId: string, offerId: string) => void;
  onDeclineIncomingOffer: (listingId: string, offerId: string) => void;
  onCancelPlayerListing: (listingId: string) => void;
  onSellCardToMarket: (
    cardId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  onGiftCardToAlly: (
    cardId: string,
    recipientName: string
  ) => { ok: boolean; message: string };
}

export const ExchangeSection: React.FC<ExchangeSectionProps> = ({
  coins,
  marketFeeRate,
  inventoryCards,
  marketListings,
  recentGifts,
  isLoadingListings,
  buyingListingId,
  marketNotice,
  allyNames,
  onBack,
  onRefreshListings,
  onBuyListing,
  onNegotiateListing,
  onAcceptIncomingOffer,
  onDeclineIncomingOffer,
  onCancelPlayerListing,
  onSellCardToMarket,
  onGiftCardToAlly,
}) => {
  const [negotiatingListingId, setNegotiatingListingId] = useState<string | null>(
    null
  );
  const [negotiatePriceInput, setNegotiatePriceInput] = useState('');
  const [tradeMode, setTradeMode] = useState<'browse' | 'sell' | 'gift'>('browse');
  const [selectedCardId, setSelectedCardId] = useState<string>(
    () => inventoryCards[0]?.id ?? ''
  );
  const [sellPrice, setSellPrice] = useState('160');
  const [giftHandle, setGiftHandle] = useState(allyNames[0] ?? 'Yoo_Joonghyuk');
  const [localActionNotice, setLocalActionNotice] = useState<string | null>(null);

  const feePctLabel = Math.round(marketFeeRate * 100);
  const resolvedSelectedCardId = inventoryCards.some((c) => c.id === selectedCardId)
    ? selectedCardId
    : (inventoryCards[0]?.id ?? '');

  return (
    <div className="flex-1 flex flex-col gap-3 py-1 overflow-y-auto no-scrollbar pb-4">
      {/* Sticky Top Back Bar */}
      <div className="sticky top-0 z-20 -mx-1 px-2.5 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-xl flex items-center justify-between gap-2 border border-white/10 border-t border-t-white/20 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Packs"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back
        </button>
        <div className="text-center">
          <h2 className="text-xs font-black tracking-[0.2em] uppercase text-white">
            PLAYER EXCHANGE
          </h2>
          <p className="text-[10px] text-white/55 tabular-nums">
            P2P Trading · {feePctLabel}% Fee
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshListings}
          aria-label="Refresh exchange listings"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 flex items-center justify-center text-white cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Mode Switcher: Browse / Sell Card / Gift Card */}
      <div
        role="tablist"
        aria-label="Exchange sections"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/[0.06] border border-white/15 shrink-0"
      >
        {(
          [
            { id: 'browse', label: 'Browse P2P' },
            { id: 'sell', label: 'Sell Card' },
            { id: 'gift', label: 'Gift Card' },
          ] as const
        ).map(({ id, label }) => {
          const active = tradeMode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTradeMode(id);
                setLocalActionNotice(null);
              }}
              className={`min-h-[32px] px-2 rounded-xl text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-white text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {(marketNotice || localActionNotice) && (
        <div
          role="status"
          className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-[11px] font-medium text-cyan-200"
        >
          {localActionNotice ?? marketNotice}
        </div>
      )}

      {tradeMode === 'sell' && (
        <section className="rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-amber-300/30 border-t border-t-amber-200/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              List Skill Card for Sale
            </span>
            <span className="text-[10px] text-white/60">Min 3 cards in vault</span>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="exchange-sell-card"
              className="block text-[11px] font-semibold text-white/75"
            >
              Select Card to Sell
            </label>
            <select
              id="exchange-sell-card"
              value={resolvedSelectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full rounded-xl bg-black/75 border border-white/25 px-3 py-2 text-xs font-bold text-white"
            >
              {inventoryCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (Lv.{card.level ?? 1} · {card.effect})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              aria-label="Asking price in coins"
              className="w-28 rounded-xl bg-black/75 border border-white/25 px-3 py-2 text-xs font-bold text-white tabular-nums"
            />
            <button
              type="button"
              disabled={!resolvedSelectedCardId}
              onClick={() => {
                const res = onSellCardToMarket(
                  resolvedSelectedCardId,
                  Number(sellPrice) || 0
                );
                setLocalActionNotice(res.message);
                if (res.ok) setTradeMode('browse');
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:bg-amber-300 cursor-pointer disabled:opacity-40"
            >
              List on Exchange
            </button>
          </div>

          <p className="text-[10px] text-white/60 tabular-nums">
            {feePctLabel}% Exchange Fee:{' '}
            {calculateMarketFee(Number(sellPrice) || 0, marketFeeRate)} coins · You receive{' '}
            {Math.max(
              0,
              Math.round(Number(sellPrice) || 0) -
                calculateMarketFee(Number(sellPrice) || 0, marketFeeRate)
            )}{' '}
            coins when sold.
          </p>
        </section>
      )}

      {tradeMode === 'gift' && (
        <section className="rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-cyan-300/30 border-t border-t-cyan-200/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-3.5 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-cyan-300">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            Gift Skill Card to Contender
          </span>

          <div className="space-y-2">
            <label
              htmlFor="exchange-gift-card"
              className="block text-[11px] font-semibold text-white/75"
            >
              Select Card to Gift
            </label>
            <select
              id="exchange-gift-card"
              value={resolvedSelectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full rounded-xl bg-black/75 border border-white/25 px-3 py-2 text-xs font-bold text-white"
            >
              {inventoryCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (Lv.{card.level ?? 1} · {card.effect})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {allyNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setGiftHandle(name)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                  giftHandle === name
                    ? 'bg-cyan-400 text-black border-cyan-300'
                    : 'bg-white/10 border-white/20 text-white/80'
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={giftHandle}
              onChange={(e) => setGiftHandle(e.target.value)}
              placeholder="Recipient handle"
              aria-label="Recipient contender handle"
              className="flex-1 min-w-0 rounded-xl bg-black/75 border border-white/25 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={!resolvedSelectedCardId}
              onClick={() => {
                const res = onGiftCardToAlly(resolvedSelectedCardId, giftHandle);
                setLocalActionNotice(res.message);
              }}
              className="py-2 px-3.5 rounded-xl bg-cyan-400 text-black text-xs font-black uppercase tracking-wider hover:bg-cyan-300 cursor-pointer shrink-0 disabled:opacity-40"
            >
              Send Gift
            </button>
          </div>

          {recentGifts.length > 0 && (
            <div className="pt-2 border-t border-white/15 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-white/60">
                Recent Sent Gifts
              </p>
              {recentGifts.slice(0, 4).map((g) => (
                <p key={g.id} className="text-[11px] text-white/75">
                  Sent <strong>{g.cardName}</strong> to {g.recipientName}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {tradeMode === 'browse' && (
        <>
          {/* Player's Own Listings & Incoming Buyer Offers */}
          {marketListings.some((l) => l.isPlayerListing) && (
            <div className="space-y-2">
              <h3 className="px-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
                Your Listed Cards &amp; Buyer Offers
              </h3>
              {marketListings
                .filter((l) => l.isPlayerListing)
                .map((listing) => {
                  const pendingOffers = (listing.offers ?? []).filter(
                    (o) => o.status === 'pending'
                  );
                  return (
                    <div
                      key={listing.id}
                      className="rounded-2xl bg-amber-500/[0.08] border border-amber-300/35 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-sm font-black uppercase text-white truncate">
                            {listing.card.name}
                          </span>
                          <span className="block text-[11px] text-amber-200/80">
                            Asking {listing.price} coins · {listing.card.effect}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCancelPlayerListing(listing.id)}
                          className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-bold text-white cursor-pointer shrink-0"
                        >
                          Cancel
                        </button>
                      </div>

                      {pendingOffers.length === 0 ? (
                        <p className="text-[10px] text-white/55">
                          Listed on Player Exchange. Awaiting buyer offers...
                        </p>
                      ) : (
                        <div className="space-y-1.5 pt-1 border-t border-white/15">
                          {pendingOffers.map((offer) => (
                            <div
                              key={offer.id}
                              className="rounded-xl bg-black/55 border border-white/15 p-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-white truncate">
                                  {offer.buyerName} offers {offer.offerPrice} coins
                                </p>
                                <p className="text-[10px] text-emerald-300 tabular-nums">
                                  You get {offer.sellerPayout} coins (-{offer.feeAmount} fee)
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAcceptIncomingOffer(listing.id, offer.id)
                                  }
                                  className="px-2.5 py-1 rounded-full bg-emerald-400 text-black text-[10px] font-black uppercase cursor-pointer hover:bg-emerald-300"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeclineIncomingOffer(listing.id, offer.id)
                                  }
                                  className="px-2 py-1 rounded-full bg-white/10 text-white/80 text-[10px] font-bold cursor-pointer hover:bg-white/20"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}

          {/* Active P2P Exchange Listings */}
          <div className="space-y-2">
            {isLoadingListings ? (
              <div className="rounded-2xl bg-white/5 border border-white/15 p-4 text-center text-xs text-white/60">
                Loading active Player Exchange listings...
              </div>
            ) : marketListings.filter((l) => !l.isPlayerListing).length === 0 ? (
              <div className="rounded-2xl bg-white/5 border border-white/15 p-4 text-center text-xs text-white/60">
                No active contender listings available right now.
              </div>
            ) : (
              marketListings
                .filter((l) => !l.isPlayerListing)
                .map((listing) => {
                  const canAfford = coins >= listing.price;
                  const isBuying = buyingListingId === listing.id;
                  const isNegotiating = negotiatingListingId === listing.id;
                  const parsedOffer = Math.round(Number(negotiatePriceInput) || 0);
                  const previewFee = calculateMarketFee(parsedOffer, marketFeeRate);
                  return (
                    <div
                      key={listing.id}
                      className="w-full text-left rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-white/10 border-t border-t-white/20 shadow-[0_16px_40px_rgba(0,0,0,0.75)] p-3.5 space-y-2.5 offscreen-auto"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="block text-sm font-black tracking-wide uppercase text-white truncate">
                            {listing.card.name}
                          </span>
                          <span className="block text-[11px] font-medium text-cyan-300">
                            {listing.card.isCursed ? 'CURSED · ' : ''}
                            {listing.card.type.toUpperCase()} · {listing.card.effect}
                          </span>
                          <span className="block text-[10px] text-white/50 mt-0.5">
                            Seller: {listing.seller}
                          </span>
                        </div>
                        <div className="shrink-0 flex flex-col items-end gap-1.5">
                          <span className="text-sm font-black italic text-amber-300 tabular-nums flex items-center gap-1">
                            <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                            {listing.price.toLocaleString()}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isNegotiating) {
                                  setNegotiatingListingId(null);
                                } else {
                                  setNegotiatingListingId(listing.id);
                                  setNegotiatePriceInput(
                                    String(Math.max(5, Math.round(listing.price * 0.85)))
                                  );
                                }
                              }}
                              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 border border-white/25 text-white hover:bg-white/20 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Handshake className="w-3 h-3" aria-hidden="true" />
                              Negotiate
                            </button>
                            <button
                              type="button"
                              disabled={!canAfford || isBuying}
                              onClick={() => onBuyListing(listing.id)}
                              className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                canAfford
                                  ? 'bg-white text-black hover:bg-zinc-200'
                                  : 'bg-white/10 border border-white/20 text-white/60'
                              }`}
                            >
                              {isBuying ? 'Buying...' : 'Buy'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {isNegotiating && (
                        <div className="rounded-xl bg-black/55 border border-white/15 p-2.5 space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={5}
                              max={coins}
                              value={negotiatePriceInput}
                              onChange={(e) => setNegotiatePriceInput(e.target.value)}
                              aria-label={`Offer price for ${listing.card.name}`}
                              className="w-24 rounded-lg bg-black/70 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white tabular-nums focus:outline-none focus:border-white"
                            />
                            <button
                              type="button"
                              disabled={parsedOffer < 5 || parsedOffer > coins}
                              onClick={() => {
                                onNegotiateListing(listing.id, parsedOffer);
                                setNegotiatingListingId(null);
                              }}
                              className="flex-1 py-1.5 px-3 rounded-lg bg-cyan-400 text-black text-[11px] font-black uppercase tracking-wider hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
                            >
                              Send Offer
                            </button>
                          </div>
                          <p className="text-[10px] text-white/60 tabular-nums">
                            If accepted: {parsedOffer} debited ·{' '}
                            {Math.max(0, parsedOffer - previewFee)} to{' '}
                            {listing.seller} ({previewFee} fee)
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
            )}
          </div>
        </>
      )}
    </div>
  );
};
