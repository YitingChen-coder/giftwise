"use client";

import { useState } from "react";
import type { GiftIdea, Preferences } from "@/lib/types";
import type { SimilarItem } from "@/lib/similar";
import SimilarStrip from "./SimilarStrip";
import { useGiftList } from "@/lib/giftList";
import { styleFor } from "./categories";
import GiftNote from "./GiftNote";
import SaveButton from "./SaveButton";
import { OffersPanel, isComparable, money, storeName, type OfferState } from "./Offers";

export default function IdeaCard({
  idea,
  index,
  prefs,
  facts,
  offers,
  isOpen,
  onCompare,
  onRetry,
  onPickSimilar,
}: {
  idea: GiftIdea;
  index: number;
  prefs: Preferences;
  facts: string[];
  offers?: OfferState;
  isOpen: boolean;
  onCompare: () => void;
  onRetry: () => void;
  onPickSimilar: (item: SimilarItem) => void;
}) {
  const [similar, setSimilar] = useState(false);
  const list = useGiftList();
  const s = styleFor(idea.category);
  const best = offers?.status === "done" ? offers.data.offers.find(isComparable) : undefined;
  const storeCount = offers?.status === "done" ? offers.data.offers.length : 0;
  const base = {
    person: prefs.recipient,
    name: idea.name,
    category: idea.category,
    estPrice: idea.estPrice,
    ...(best ? { price: best.price, priceText: best.priceText, store: storeName(best), link: best.link, thumbnail: best.thumbnail } : {}),
  };

  return (
    <li
      className={`group/card overflow-hidden rounded-3xl bg-paper ring-1 transition-all animate-[rise_.35s_ease-out_both] ${
        isOpen ? "shadow-xl ring-forest/25" : "shadow-[0_2px_12px_-6px_rgba(22,61,50,0.18)] ring-line hover:shadow-lg"
      }`}
      style={{ animationDelay: `${Math.min(index, 4) * 60}ms` }}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3.5 sm:gap-5">
          <div className="relative shrink-0">
            {best?.thumbnail ? (
              <button type="button" onClick={onCompare} aria-label={`${isOpen ? "Hide" : "Show"} store photos and prices for ${idea.name}`} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={best.thumbnail} alt="" className="h-16 w-16 rounded-2xl bg-white object-contain p-1 ring-1 ring-line sm:h-20 sm:w-20" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCompare}
                aria-label={`See real store photos and prices for ${idea.name}`}
                title="See real store photos"
                className={`group/tile relative grid h-16 w-16 place-items-center overflow-hidden rounded-2xl ring-1 ring-black/5 transition hover:shadow-md sm:h-20 sm:w-20 ${s.tile}`}
              >
                <span aria-hidden className="text-3xl transition group-hover/tile:-translate-y-1.5 group-hover/tile:scale-105 sm:text-[2.6rem]">
                  {idea.icon ?? s.emoji}
                </span>
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 bg-forest/90 py-0.5 text-center text-[10px] font-semibold text-ivory opacity-0 transition group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100"
                >
                  📷 Photos
                </span>
              </button>
            )}
            <span className="pointer-events-none absolute -left-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-forest text-[11px] font-semibold text-ivory ring-2 ring-paper">
              {index + 1}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className={`text-[11px] font-bold uppercase tracking-[0.12em] ${s.text}`}>
              {s.label}
              {idea.similarTo && (
                <span className="ml-2 normal-case tracking-normal text-muted">
                  · {idea.similarTo.angle} alternative to {idea.similarTo.name}
                </span>
              )}
            </p>
            <h3 className="mt-0.5 font-display text-xl leading-snug text-charcoal sm:text-[1.35rem]">{idea.name}</h3>
          </div>
          <SaveButton item={base} budget={prefs.budget} />
        </div>

        <div className="sm:pl-[100px]">
          <p className="mt-3 text-[15px] leading-relaxed text-charcoal/85 sm:mt-1">{idea.why}</p>
          <Evidence idea={idea} />

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onCompare}
              aria-expanded={isOpen}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                isOpen ? "bg-white text-forest ring-1 ring-forest" : "bg-forest text-ivory shadow-sm hover:bg-forest-soft"
              }`}
            >
              {isOpen ? "Hide prices" : "Compare prices & photos"}
              <span aria-hidden className={`transition-transform ${isOpen ? "rotate-180" : ""}`}>
                ⌄
              </span>
            </button>
            {best ? (
              <span className="rounded-full bg-forest/8 px-3 py-1.5 text-sm text-muted">
                from <strong className="text-forest">{best.priceText}</strong> at {storeName(best)}
                {storeCount > 1 && ` · ${storeCount} stores`}
              </span>
            ) : (
              <span className="text-sm text-muted" title="The AI's rough estimate, not a store price">
                ~{money(idea.estPrice)} estimate
              </span>
            )}
            <button
              type="button"
              onClick={() => setSimilar((v) => !v)}
              aria-expanded={similar}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${
                similar ? "bg-forest/10 text-forest" : "text-forest hover:bg-forest/5"
              }`}
            >
              <span aria-hidden>✦</span> Similar
            </button>
            <GiftNote
              recipient={prefs.recipient}
              gift={idea.name}
              occasion={prefs.occasion}
              facts={facts}
              onKeep={(note) => list.upsert({ ...base, note }, prefs.budget)}
            />
          </div>
        </div>
      </div>
      {similar && (
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <SimilarStrip
            name={idea.name}
            maxPrice={prefs.budget}
            refPrice={best?.price ?? idea.estPrice}
            onClose={() => setSimilar(false)}
            pickLabel="Add & compare"
            onPick={(item) => {
              onPickSimilar(item);
              setSimilar(false);
            }}
          />
        </div>
      )}
      {isOpen && (
        <OffersPanel
          state={offers}
          budget={prefs.budget}
          target={idea.name}
          onRetry={onRetry}
          onSimilar={() => {
            setSimilar(true);
            onCompare();
          }}
        />
      )}
    </li>
  );
}

/** Which of the shopper's own words a reason rests on, and anything the grounding check removed. */
function Evidence({ idea }: { idea: GiftIdea }) {
  if (!idea.evidence?.length && !idea.removedClaims?.length) return null;
  return (
    <div className="mt-2.5 space-y-1.5 text-xs">
      {idea.evidence?.length ? (
        <p className="flex flex-wrap items-center gap-1.5 text-muted">
          <span>Based on what you said:</span>
          {idea.evidence.map((q) => (
            <mark key={q} className="rounded-md bg-gold/20 px-1.5 py-0.5 text-charcoal">
              “{q}”
            </mark>
          ))}
        </p>
      ) : null}
      {idea.removedClaims?.length ? (
        <details className="text-muted">
          <summary className="cursor-pointer select-none text-burgundy/90">Reason edited: removed a detail you didn&apos;t give</summary>
          <p className="mt-1 pl-3">
            The AI first wrote {idea.removedClaims.map((c) => `“${c}”`).join(", ")}. You never said that, so we took it out.
          </p>
        </details>
      ) : null}
    </div>
  );
}
