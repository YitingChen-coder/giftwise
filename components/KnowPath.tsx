"use client";

import { useState } from "react";
import { OffersPanel, Spinner, type OfferState } from "./Offers";

const EXAMPLES = ["Kindle Paperwhite", "Stanley Quencher 40 oz", "LEGO Botanical Bouquet", "Apple AirPods Pro 2"];
const BUDGETS: { label: string; max: number }[] = [
  { label: "Any price", max: 2000 },
  { label: "up to $50", max: 50 },
  { label: "up to $100", max: 100 },
  { label: "up to $250", max: 250 },
];

/** "I know what I want": skip the questions and go straight to the price comparison. */
export default function KnowPath() {
  const [product, setProduct] = useState("");
  const [max, setMax] = useState(2000);
  const [searched, setSearched] = useState<{ q: string; max: number } | null>(null);
  const [state, setState] = useState<OfferState | undefined>();

  async function search(q: string, budget = max) {
    const query = q.trim();
    if (query.length < 2) return;
    setProduct(query);
    setSearched({ q: query, max: budget });
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/offers?${new URLSearchParams({ q: query, max: String(budget), idea: query })}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't load prices.");
      setState({ status: "done", data });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't load prices." });
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(product);
        }}
        className="overflow-hidden rounded-3xl bg-paper shadow-[0_12px_40px_-12px_rgba(22,61,50,0.18)] ring-1 ring-line"
      >
        <div className="h-1.5 bg-gradient-to-r from-forest via-gold to-burgundy" aria-hidden />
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
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>Try:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" onClick={() => search(ex)} className="rounded-full bg-ivory px-2.5 py-1 text-forest ring-1 ring-line hover:ring-forest/50">
                {ex}
              </button>
            ))}
          </div>
        </div>
      </form>

      {searched && (
        <section aria-labelledby="know-results" className="overflow-hidden rounded-2xl bg-paper shadow-sm ring-1 ring-line">
          <div className="px-5 pt-5 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Where to buy</p>
            <h2 id="know-results" className="mt-1 font-display text-2xl text-forest">
              {searched.q}
              {searched.max < 2000 && <span className="text-burgundy"> · up to ${searched.max}</span>}
            </h2>
          </div>
          <div className="mt-4">
            <OffersPanel state={state} budget={searched.max} onRetry={() => search(searched.q, searched.max)} />
          </div>
        </section>
      )}
    </div>
  );
}
