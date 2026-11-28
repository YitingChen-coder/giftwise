"use client";

import type { Offer, OffersResponse } from "@/lib/types";

export type OfferState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: OffersResponse };


export const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });


export function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />;
}

export const isComparable = (o: Offer) => o.tier === "same" && o.condition !== "resale";
export const storeName = (o: Offer) => o.source.split(" - ")[0];

export function OffersPanel({ state, budget, onRetry }: { state?: OfferState; budget: number; onRetry?: () => void }) {
  if (!state || state.status === "loading") {
    return (
      <div className="border-t border-line bg-ivory/60 px-4 py-5 sm:px-6" aria-live="polite">
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> Checking stores for real prices…
        </p>
        <div className="mt-4 space-y-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-line/60" />
          ))}
        </div>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-burgundy/5 px-6 py-5 text-sm text-burgundy">
        <span>{state.message}</span>
        {onRetry && !/used up|aren't connected/.test(state.message) && (
          <button type="button" onClick={onRetry} className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-burgundy ring-1 ring-burgundy/30 hover:bg-burgundy/5">
            Try again
          </button>
        )}
      </div>
    );
  }
  const { offers, fetchedAt, overBudgetCount, stats, hiddenCount, labeledBy, hidden = [] } = state.data;
  const time = new Date(fetchedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const main = offers.filter((o) => o.tier !== "alternative");
  const related = offers.filter((o) => o.tier === "alternative").slice(0, 3);
  const best = main.find(isComparable);

  return (
    <div className="border-t border-line bg-ivory/70 px-4 py-5 sm:px-6" aria-live="polite">
      {offers.length === 0 ? (
        <div className="space-y-1 text-sm text-muted">
          <p className="font-medium text-charcoal">No store listings matched this idea within {money(budget)}.</p>
          <p>
            {hiddenCount > 0
              ? `The store search returned ${hiddenCount} listing${hiddenCount > 1 ? "s" : ""}, but none ${hiddenCount > 1 ? "were" : "was"} this item, so we didn't show ${hiddenCount > 1 ? "them" : "it"} as a match.`
              : overBudgetCount > 0
                ? `${overBudgetCount} listing${overBudgetCount > 1 ? "s were" : " was"} over budget.`
                : "The store search came back empty."}{" "}
            Try another idea, or search it by name in “I know what I want”.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest">Price comparison</p>
            <p className="text-xs text-muted">
              {offers.length} store{offers.length > 1 ? "s" : ""} within budget · checked {time}
            </p>
          </div>

          {hiddenCount > 0 && (
            <p className="mt-1 text-xs text-muted">
              Hid {hiddenCount} listing{hiddenCount > 1 ? "s" : ""} that didn&apos;t fit this idea (accessories, parts, unrelated items).
            </p>
          )}

          {best ? (
            <BestPrice offer={best} stats={stats} />
          ) : (
            <p className="mt-3 rounded-xl bg-white px-4 py-3 text-sm text-charcoal ring-1 ring-line">
              We didn&apos;t find a new listing of this exact item, so there&apos;s no best price to recommend. The listings below are
              used, other versions, or alternatives. Check them before you buy.
            </p>
          )}

          {main.length > 0 && <OfferTable offers={main} bestLink={best?.link} caption="Same item, different stores" />}
          {related.length > 0 && (
            <OfferTable
              offers={related}
              caption="Worth a look instead"
              note="Different products that could work as this gift. Kept out of the price comparison."
            />
          )}
        </>
      )}
      {hidden.length > 0 && (
        <details className="mt-4 rounded-xl bg-white/70 px-4 py-3 text-sm ring-1 ring-line">
          <summary className="cursor-pointer select-none font-medium text-forest">
            See the {hidden.length} hidden listing{hidden.length > 1 ? "s" : ""}
          </summary>
          <p className="mt-2 text-xs text-muted">The AI check judged these not to be this item (accessories, parts, or something else).</p>
          <ul className="mt-2 divide-y divide-line">
            {hidden.map((h, i) => (
              <li key={h.link + i} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="min-w-0">
                  <span className="block truncate text-charcoal" title={h.title}>
                    {h.title}
                  </span>
                  <span className="text-muted">{storeName({ source: h.source } as Offer)}</span>
                </span>
                <span className="shrink-0 text-muted">{h.priceText}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        Prices from Google Shopping (via SerpApi), checked {time}. “View” opens the Google Shopping listing, where you can go to the store.{" "}
        {labeledBy === "ai" ? (
          <>
            An AI check compared each listing title with this idea: <strong>Same product</strong> is exactly this kind of item,{" "}
            <strong>Other version</strong> is another size, generation, or bundle, and <strong>Alternative</strong> is a different product.
          </>
        ) : (
          <>The AI match check wasn&apos;t available, so listings were matched by the words in their titles. Check before you buy.</>
        )}{" "}
        Only new, same-product listings can be the best price. <strong>Resale</strong> means a marketplace seller or a used, refurbished, or
        open-box item. Each store appears once. Shipping and tax may not be included. The price check compares today&apos;s stores only.{" "}
        <strong>It isn&apos;t price history</strong>, and we won&apos;t guess history.
      </p>
    </div>
  );
}

/** The answer first: where to buy, and whether that price is good compared with the other stores found today. */
function BestPrice({ offer: o, stats }: { offer: Offer; stats: OffersResponse["stats"] }) {
  let verdict: { tone: "good" | "ok" | "info"; text: string };
  if (!stats || stats.count < 3) {
    verdict = {
      tone: "info",
      text:
        stats?.count === 2
          ? "Only 2 stores sell this exact item new right now, too few to judge whether this is a good price."
          : "Only 1 store sells this exact item new right now, so there's nothing to compare it with yet.",
    };
  } else {
    const pct = Math.round(((stats.median - o.price) / stats.median) * 100);
    verdict =
      pct >= 5
        ? { tone: "good", text: `Good price: ${pct}% below the typical price (${money(stats.median)}) across ${stats.count} stores today.` }
        : { tone: "ok", text: `Typical price: close to the middle (${money(stats.median)}) of ${stats.count} stores today. Prices range ${money(stats.low)}–${money(stats.high)}.` };
  }
  return (
    <div className="mt-3 overflow-hidden rounded-2xl bg-white shadow-sm ring-2 ring-gold">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <Thumb src={o.thumbnail} size="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">Best price</p>
          <p className="text-base font-semibold leading-tight text-charcoal">
            {o.priceText} <span className="font-normal text-muted">at</span> {storeName(o)}
          </p>
          <p className="truncate text-xs text-muted" title={o.title}>
            {o.title}
          </p>
          {o.delivery && <p className="text-xs text-forest">{o.delivery}</p>}
        </div>
        <a
          href={o.link}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="w-full shrink-0 rounded-full bg-burgundy px-4 py-2.5 text-center text-sm font-semibold text-ivory transition hover:bg-[#7a1f2e] sm:w-auto"
        >
          View ↗<span className="sr-only"> offer from {storeName(o)} on Google Shopping (opens in new tab)</span>
        </a>
      </div>
      <p
        className={`flex items-start gap-2 px-4 py-2.5 text-sm ${
          verdict.tone === "good" ? "bg-forest/10 text-forest" : verdict.tone === "ok" ? "bg-gold/15 text-charcoal" : "bg-ivory text-muted"
        }`}
      >
        <span aria-hidden>{verdict.tone === "good" ? "✓" : verdict.tone === "ok" ? "≈" : "i"}</span>
        <span>{verdict.text}</span>
      </p>
    </div>
  );
}

const TIER = {
  same: { label: "Same product", cls: "bg-forest/10 text-forest" },
  line: { label: "Other version", cls: "bg-gold/25 text-charcoal" },
  alternative: { label: "Alternative", cls: "bg-line/70 text-muted" },
} as const;

const COLS = "sm:grid sm:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_6.5rem_5rem_4.5rem] sm:items-center sm:gap-3";

function OfferTable({ offers, caption, note, bestLink }: { offers: Offer[]; caption: string; note?: string; bestLink?: string }) {
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-charcoal">{caption}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
      <div role="table" aria-label={caption} className="mt-2 overflow-hidden rounded-xl bg-white ring-1 ring-line">
        <div role="row" className={`hidden border-b border-line bg-ivory/80 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted ${COLS}`}>
          <span role="columnheader">Store</span>
          <span role="columnheader">Listing</span>
          <span role="columnheader">Delivery</span>
          <span role="columnheader" className="text-right">Price</span>
          <span role="columnheader" className="sr-only">Link</span>
        </div>
        {offers.map((o, i) => (
          <OfferRow key={o.link + i} offer={o} isBest={o.link === bestLink} />
        ))}
      </div>
    </div>
  );
}

function OfferRow({ offer: o, isBest }: { offer: Offer; isBest: boolean }) {
  const store = storeName(o);
  return (
    <div
      role="row"
      className={`grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-b border-line px-3 py-3 last:border-b-0 ${COLS} ${isBest ? "bg-gold/10" : ""}`}
    >
      <div role="cell" className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 sm:col-start-auto sm:row-start-auto">
        <Thumb src={o.thumbnail} size="h-9 w-9" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-charcoal">{store}</p>
          {isBest && <p className="text-[10px] font-bold uppercase tracking-wide text-burgundy">Best price</p>}
        </div>
      </div>
      <div role="cell" className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto">
        <p className="truncate text-xs text-muted" title={o.title}>
          {o.title}
        </p>
        <p className="mt-1 flex flex-wrap gap-1">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${TIER[o.tier].cls}`}>{TIER[o.tier].label}</span>
          {o.condition === "resale" && (
            <span className="rounded-full bg-burgundy/10 px-2 py-0.5 text-[10px] font-semibold text-burgundy">Resale / used</span>
          )}
          {o.rating ? (
            <span className="px-1 text-[11px] text-muted">
              <span className="text-gold">★</span> {o.rating}
              {o.reviews ? ` (${o.reviews.toLocaleString()})` : ""}
            </span>
          ) : null}
        </p>
      </div>
      <p role="cell" className="row-start-3 text-xs text-forest sm:row-start-auto">
        {o.delivery ?? <span className="hidden text-muted sm:inline">—</span>}
      </p>
      <p role="cell" className="col-start-2 row-start-1 text-right text-base font-semibold text-forest sm:col-start-auto sm:row-start-auto">
        {o.priceText}
      </p>
      <div role="cell" className="col-start-2 row-start-3 text-right sm:col-start-auto sm:row-start-auto">
        <a
          href={o.link}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-burgundy ring-1 ring-burgundy/30 transition hover:bg-burgundy/5"
        >
          View ↗<span className="sr-only"> offer from {store} on Google Shopping (opens in new tab)</span>
        </a>
      </div>
    </div>
  );
}

function Thumb({ src, size }: { src?: string; size: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`${size} shrink-0 rounded-lg bg-white object-contain ring-1 ring-line`} loading="lazy" />
  ) : (
    <div className={`${size} shrink-0 rounded-lg bg-ivory ring-1 ring-line`} />
  );
}
