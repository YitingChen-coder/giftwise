"use client";

import { useEffect, useMemo, useState } from "react";
import FilterPanel, { bucketOf, passes, priceFacet, type FacetGroup, type Selected } from "./Filters";
import type { Offer } from "@/lib/types";
import Crumbs from "./Crumbs";
import Icon from "./Icon";
import type { View } from "./AppShell";
import { OffersPanel, Spinner, isComparable, storeName, type OfferState } from "./Offers";
import SaveButton from "./SaveButton";
import SimilarStrip from "./SimilarStrip";

/** Popular gifts to price-check: a browsable start, like a shop's "trending" row. */
const POPULAR = [
  { icon: "☕", name: "Bodum French press" },
  { icon: "🌱", name: "Fiskars garden tool set" },
  { icon: "💐", name: "LEGO Botanical Bouquet" },
  { icon: "📚", name: "Kindle Paperwhite" },
  { icon: "🕯️", name: "Yankee Candle large jar" },
  { icon: "🧣", name: "Cashmere scarf" },
  { icon: "🛋️", name: "Sunbeam heated throw" },
  { icon: "🎲", name: "Catan board game" },
];
const BUDGETS: { label: string; max: number }[] = [
  { label: "Any price", max: 2000 },
  { label: "up to $50", max: 50 },
  { label: "up to $100", max: 100 },
  { label: "up to $250", max: 250 },
];

/** "I know what I want": skip the questions and go straight to the price comparison. */
export default function KnowPath({
  view,
  request,
  onResults,
  onHome,
  onFind,
  onLanding,
}: {
  view: View;
  request: { q: string; n: number } | null;
  onResults: () => void;
  onHome: () => void;
  onFind: () => void;
  onLanding: () => void;
}) {
  const [product, setProduct] = useState("");
  const [max, setMax] = useState(2000);
  const [searched, setSearched] = useState<{ q: string; max: number; query: string } | null>(null);
  const [state, setState] = useState<OfferState | undefined>();
  const [sel, setSel] = useState<Selected>({});

  /** label = what the shopper sees and what listings are matched against; query = what we send to the store search. */
  async function search(label: string, budget = max, query = label) {
    const name = label.trim();
    if (name.length < 2) return;
    setProduct(name);
    setSearched({ q: name, max: budget, query: query.trim() });
    setState({ status: "loading" });
    setSel({});
    onResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch(`/api/offers?${new URLSearchParams({ q: query.trim(), max: String(budget), idea: name })}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't load prices.");
      setState({ status: "done", data });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't load prices." });
    }
  }

  // A search from the top bar.
  useEffect(() => {
    if (request) search(request.q, 2000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  const best = state?.status === "done" ? state.data.offers.find(isComparable) : undefined;
  const showResults = !!searched && view === "results";

  const all = useMemo(() => (state?.status === "done" ? state.data.offers : []), [state]);
  const facets: FacetGroup[] = useMemo(() => {
    const count = (f: (o: Offer) => boolean) => all.filter(f).length;
    return [
      priceFacet(all.map((o) => o.price)),
      {
        key: "condition",
        title: "Condition",
        options: [
          { value: "new", label: "New", count: count((o) => o.condition === "new") },
          { value: "resale", label: "Resale or used", count: count((o) => o.condition === "resale") },
        ].filter((o) => o.count),
      },
      {
        key: "tier",
        title: "Match",
        options: [
          { value: "same", label: "Same product", count: count((o) => o.tier === "same") },
          { value: "line", label: "Other version", count: count((o) => o.tier === "line") },
          { value: "alternative", label: "Alternative", count: count((o) => o.tier === "alternative") },
        ].filter((o) => o.count),
      },
      {
        key: "store",
        title: "Store",
        options: [...new Set(all.map((o) => storeName(o)))]
          .map((st) => ({ value: st, label: st, count: count((o) => storeName(o) === st) }))
          .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
          .slice(0, 10),
      },
    ];
  }, [all]);
  const filter = (o: Offer) => passes(sel, { price: bucketOf(o.price), condition: o.condition, tier: o.tier, store: storeName(o) });
  const anySel = Object.values(sel).some((v) => v.length);
  const filters = <FilterPanel groups={facets} selected={sel} onChange={setSel} title="Filter listings" />;

  return (
    <div className={`mx-auto space-y-6 ${showResults ? "max-w-6xl" : "max-w-3xl"}`}>
      {showResults && searched && (
        <Crumbs
          onBack={() => window.history.back()}
          trail={[{ label: "Home", onClick: onLanding }, { label: "Compare prices", onClick: onHome }, { label: searched.q }]}
        />
      )}
      {!showResults && (
      <>
      <div className="text-center">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          <span className="text-gold">$</span> Price check
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight tracking-tight text-forest sm:text-5xl">
          Know the gift? <span className="italic text-burgundy">Pay less for it.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-muted">We check real stores, keep used and look-alike listings out of the comparison, and tell you if today&apos;s best price is actually good.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(product);
        }}
        className="overflow-hidden rounded-3xl bg-paper shadow-[0_20px_60px_-24px_rgba(22,61,50,0.35)] ring-1 ring-line"
      >
        <div className="space-y-5 p-5 sm:p-8">
          <div>
            <label htmlFor="product" className="font-display text-2xl text-forest">
              What are you buying?
            </label>
            <p className="mt-1 text-sm text-muted">Type the product. We&apos;ll find where it costs least today, and say how good that price is.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="product"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              maxLength={120}
              placeholder="e.g. Kindle Paperwhite"
              className="flex-1 rounded-full border border-line bg-white px-5 py-3.5 text-charcoal placeholder:text-muted/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
            <button
              type="submit"
              disabled={product.trim().length < 2 || state?.status === "loading"}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-burgundy px-7 py-3.5 font-semibold text-ivory shadow-lg shadow-burgundy/20 transition hover:bg-[#7a1f2e] disabled:opacity-60"
            >
              {state?.status === "loading" ? (
                <>
                  <Spinner /> Checking stores…
                </>
              ) : (
                "Compare prices"
              )}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {BUDGETS.map((b) => (
              <button
                key={b.max}
                type="button"
                aria-pressed={max === b.max}
                onClick={() => setMax(b.max)}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                  max === b.max ? "border-forest bg-forest text-ivory" : "border-line bg-white text-charcoal hover:border-forest/60"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </form>

      <section aria-labelledby="popular" className="space-y-3">
        <h2 id="popular" className="font-display text-2xl text-forest">
          Popular gifts to price-check
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {POPULAR.map((p) => (
            <li key={p.name}>
              <button
                type="button"
                onClick={() => search(p.name, max)}
                className="flex h-full w-full flex-col items-start gap-2 rounded-2xl bg-white p-3.5 text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-md hover:ring-forest/40"
              >
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-xl bg-ivory text-2xl ring-1 ring-line">
                  {p.icon}
                </span>
                <span className="text-sm font-semibold leading-tight text-charcoal">{p.name}</span>
                <span className="mt-auto text-xs font-medium text-burgundy">Compare prices →</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onFind}
          className="flex w-full items-center gap-3 rounded-2xl bg-forest px-4 py-3.5 text-left text-ivory transition hover:-translate-y-0.5"
        >
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold text-xl">
            🤔
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Not sure what to get?</span>
            <span className="text-sm text-ivory/75">Describe the person and get ideas you can check.</span>
          </span>
          <span aria-hidden className="text-gold">
            →
          </span>
        </button>
      </section>
      </>
      )}

      {showResults && searched && (
      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-32">
          {state?.status === "done" && all.length > 1 && (
            <>
              <div className="hidden lg:block">{filters}</div>
              <details className="group lg:hidden">
                <summary className="btn btn-secondary w-full justify-between [&::-webkit-details-marker]:hidden">
                  Filter listings{anySel ? " (on)" : ""}
                  <Icon name="chevronDown" className="h-4 w-4 transition group-open:rotate-180" />
                </summary>
                <div className="mt-2">{filters}</div>
              </details>
            </>
          )}
        </aside>
        <div className="min-w-0 space-y-6">
        <section aria-labelledby="know-results" className="[&>div:last-child>div]:rounded-b-3xl rounded-3xl bg-paper shadow-sm ring-1 ring-line">
          <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5 sm:px-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-burgundy">Where to buy</p>
              <h2 id="know-results" className="mt-1 scroll-mt-40 font-display text-2xl text-forest">
                {searched.q}
                {searched.max < 2000 && <span className="text-burgundy"> · up to ${searched.max}</span>}
              </h2>
            </div>
            {best && (
              <SaveButton
                key={searched.q}
                item={{ name: searched.q, price: best.price, priceText: best.priceText, store: storeName(best), link: best.link, thumbnail: best.thumbnail }}
                size="lg"
              />
            )}
          </div>
          <div className="mt-4">
            <OffersPanel
              state={state}
              budget={searched.max}
              target={searched.q}
              onRetry={() => search(searched.q, searched.max, searched.query)}
              filter={anySel ? filter : undefined}
              onClearFilter={() => setSel({})}
            />
          </div>
        </section>

      {state?.status === "done" && (
        <SimilarStrip
          key={`${searched.q}|${searched.max}`}
          name={searched.q}
          maxPrice={searched.max}
          refPrice={best?.price}
          title={state.data.offers.length ? "Similar products" : "No exact match. Try one of these"}
          subtitle={
            state.data.offers.length
              ? `Cheaper, better, or different takes on “${searched.q}”. Tap one to compare its prices.`
              : `AI suggestions close to “${searched.q}” that stores are more likely to sell.`
          }
          onPick={(it) => {
            search(it.name, searched.max, it.searchQuery);
          }}
        />
      )}
        </div>
      </div>
      )}
    </div>
  );
}
