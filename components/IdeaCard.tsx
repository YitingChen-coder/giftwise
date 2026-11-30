"use client";

import { useState } from "react";
import type { GiftIdea, Preferences } from "@/lib/types";
import type { SimilarItem } from "@/lib/similar";
import SimilarStrip from "./SimilarStrip";
import { useGiftList } from "@/lib/giftList";
import { styleFor } from "./categories";
import { useGiftNote } from "./GiftNote";
import Icon from "./Icon";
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

  const note = useGiftNote({
    recipient: prefs.recipient,
    gift: idea.name,
    occasion: prefs.occasion,
    facts,
    onKeep: (text) => list.upsert({ ...base, note: text }, prefs.budget),
  });

  return (
    <li
      className={`card overflow-hidden transition-shadow animate-[rise_.35s_ease-out_both] ${isOpen ? "ring-forest/30 shadow-lg" : "hover:shadow-md"}`}
      style={{ animationDelay: `${Math.min(index, 4) * 60}ms` }}
    >
      <div className="flex gap-4 p-4 sm:gap-6 sm:p-6">
        <div className="relative shrink-0">
          {best?.thumbnail ? (
            <button type="button" onClick={onCompare} aria-label={`${isOpen ? "Hide" : "Show"} store photos and prices for ${idea.name}`} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={best.thumbnail} alt="" className="h-20 w-20 rounded-xl bg-white object-contain p-1.5 ring-1 ring-line sm:h-28 sm:w-28" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onCompare}
              aria-label={`See real store photos and prices for ${idea.name}`}
              title="See real store photos"
              className={`group/tile relative grid h-20 w-20 place-items-center overflow-hidden rounded-xl ring-1 ring-black/5 transition hover:shadow-md sm:h-28 sm:w-28 ${s.tile}`}
            >
              <span aria-hidden className="text-4xl drop-shadow-sm transition group-hover/tile:-translate-y-2 group-hover/tile:scale-105 sm:text-5xl">
                {idea.icon ?? s.emoji}
              </span>
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-1 bg-forest/90 py-1 text-[10px] font-semibold text-ivory transition group-hover/tile:translate-y-0 group-focus-visible/tile:translate-y-0"
              >
                <Icon name="camera" className="h-3 w-3" /> Photos
              </span>
            </button>
          )}
          <span className="pointer-events-none absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-forest text-[11px] font-semibold text-ivory ring-2 ring-white">
            {index + 1}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${s.text}`}>
                  <span aria-hidden className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.label}
                </span>
                {idea.similarTo && (
                  <span className="text-xs text-muted">
                    {idea.similarTo.angle} alternative to {idea.similarTo.name}
                  </span>
                )}
              </p>
              <h3 className="mt-1.5 font-display text-xl leading-snug text-charcoal sm:text-[1.4rem]">{idea.name}</h3>
            </div>
            <SaveButton item={base} budget={prefs.budget} />
          </div>
          <p className="mt-2 hidden text-[15px] leading-relaxed text-charcoal/80 sm:block">{idea.why}</p>
          <div className="hidden sm:block">
            <Evidence idea={idea} />
          </div>
        </div>
      </div>
      {/* Phones: the reason runs full width under the picture. */}
      <div className="-mt-1 px-4 pb-4 sm:hidden">
        <p className="text-[15px] leading-relaxed text-charcoal/80">{idea.why}</p>
        <Evidence idea={idea} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line/80 bg-ivory/50 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          {best ? (
            <>
              <p className="text-lg font-semibold leading-tight text-forest">
                {best.priceText}
                <span className="ml-1.5 text-sm font-normal text-muted">at {storeName(best)}</span>
              </p>
              <p className="text-xs text-muted">Best new price{storeCount > 1 ? ` · ${storeCount} stores` : ""}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold leading-tight text-charcoal">~{money(idea.estPrice)}</p>
              <p className="text-xs text-muted" title="The AI's rough estimate, not a store price">
                AI estimate · real prices one tap away
              </p>
            </>
          )}
        </div>
        <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:items-center sm:gap-1">
          <button
            type="button"
            onClick={() => setSimilar((v) => !v)}
            aria-expanded={similar}
            className={`btn btn-ghost ${similar ? "bg-forest/8" : ""}`}
          >
            <Icon name="sparkles" /> Similar
          </button>
          {note.button}
          <button type="button" onClick={onCompare} aria-expanded={isOpen} className={`btn order-first col-span-2 sm:order-none sm:col-span-1 sm:ml-1 ${isOpen ? "btn-secondary" : "btn-primary"}`}>
            {isOpen ? "Hide prices" : "Compare prices & photos"}
            <Icon name="chevronDown" className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {note.panel && <div className="px-4 pb-4 pt-1 sm:px-6">{note.panel}</div>}
      {similar && (
        <div className="px-4 pb-4 sm:px-6 sm:pb-6">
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
            <mark key={q} className="rounded-sm bg-gold/15 px-1 italic text-charcoal">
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
