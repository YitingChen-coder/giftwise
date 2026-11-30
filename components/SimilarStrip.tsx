"use client";

import { useCallback, useEffect, useState } from "react";
import type { SimilarItem, SimilarResult } from "@/lib/similar";
import Icon from "./Icon";
import { Spinner, money } from "./Offers";

const ANGLE: Record<SimilarItem["angle"], { icon: string; label: string; cls: string }> = {
  cheaper: { icon: "💸", label: "Cheaper", cls: "bg-emerald-100 text-emerald-900" },
  upgrade: { icon: "⭐", label: "Upgrade", cls: "bg-amber-100 text-amber-900" },
  "other brand": { icon: "🔁", label: "Other brand", cls: "bg-sky-100 text-sky-900" },
  "different take": { icon: "💡", label: "Different take", cls: "bg-violet-100 text-violet-900" },
};

/** Four AI-suggested alternatives to one product, each from a different angle. Tap one to compare its prices. */
export default function SimilarStrip({
  name,
  maxPrice,
  refPrice,
  title,
  subtitle,
  pickLabel = "Compare prices",
  onPick,
  onClose,
}: {
  name: string;
  maxPrice: number;
  /** What the original costs (real best price, else the AI estimate), so "cheaper" really is cheaper. */
  refPrice?: number;
  title?: string;
  subtitle?: string;
  pickLabel?: string;
  onPick: (item: SimilarItem) => void;
  onClose?: () => void;
}) {
  const [state, setState] = useState<{ status: "loading" } | { status: "error"; message: string } | { status: "done"; items: SimilarItem[]; checks: SimilarResult["checks"] }>({
    status: "loading",
  });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/similar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, maxPrice, refPrice: refPrice ? Math.round(refPrice * 100) / 100 : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't find similar products.");
      setState({ status: "done", items: data.items, checks: data.checks ?? [] });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't find similar products." });
    }
  }, [name, maxPrice, refPrice]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section aria-label={title ?? `Similar to ${name}`} className="rounded-2xl bg-ivory/80 p-4 ring-1 ring-line animate-[rise_.25s_ease-out] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg text-forest">{title ?? "Similar products"}</p>
          <p className="text-xs text-muted">{subtitle ?? `AI suggestions like “${name}”. Tap one to see real prices and photos.`}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close similar products" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-line/50">
            ×
          </button>
        )}
      </div>

      {state.status === "loading" && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
          <p className="col-span-full flex items-center gap-2 text-sm text-muted">
            <Spinner /> Finding similar products and checking real stores…
          </p>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white ring-1 ring-line" />
          ))}
        </div>
      )}
      {state.status === "error" && (
        <p role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-burgundy">
          {state.message}
          <button type="button" onClick={load} className="rounded-full bg-white px-3 py-1 text-xs font-semibold ring-1 ring-burgundy/30">
            Try again
          </button>
        </p>
      )}
      {state.status === "done" &&
        (state.items.length ? (
          <>
          {state.checks.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-forest">
              <Icon name="search" className="h-3.5 w-3.5" />
              The AI checked {state.checks.length === 1 ? "1 suggestion" : `${state.checks.length} suggestions`} at real stores just now
              {state.checks.some((c) => !c.found) && " and replaced what it couldn't find"}.
            </p>
          )}
          <ul className="-mx-1 mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
            {state.items.map((it) => {
              const a = ANGLE[it.angle];
              const v = it.verified;
              return (
                <li key={it.name} className="flex w-[78%] shrink-0 snap-start flex-col rounded-xl sm:w-auto bg-white p-3.5 ring-1 ring-line transition hover:shadow-md hover:ring-forest/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${a.cls}`}>
                      <span aria-hidden>{a.icon}</span> {a.label}
                    </span>
                  </div>
                  <p className="mt-2.5 flex items-center gap-2.5 text-sm font-semibold leading-snug text-charcoal">
                    {v?.found && v.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.thumbnail} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-0.5 ring-1 ring-line" loading="lazy" />
                    ) : (
                      <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ivory text-2xl ring-1 ring-line">
                        {it.icon ?? a.icon}
                      </span>
                    )}
                    {it.name}
                  </p>
                  {v?.found ? (
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <strong className="text-forest">{v.priceText}</strong>
                      <span className="text-muted">at {v.store}</span>
                      <span className="inline-flex items-center gap-1 rounded bg-forest/10 px-1.5 py-0.5 text-[10px] font-semibold text-forest">
                        <Icon name="check" className="h-3 w-3" /> Store price, checked now
                      </span>
                    </p>
                  ) : (
                    <p className="mt-2 text-sm">
                      <strong className="text-charcoal">~{money(it.estPrice)}</strong> <span className="text-muted">AI estimate</span>
                    </p>
                  )}
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{it.note}</p>
                  <button
                    type="button"
                    onClick={() => onPick(it)}
                    className="mt-3 self-start rounded-full bg-forest px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-forest-soft"
                  >
                    {pickLabel} →
                  </button>
                </li>
              );
            })}
          </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">No similar products within this price limit.</p>
        ))}
      <p className="mt-3 text-[11px] text-muted">“Store price” means the AI checked it at a real store just now; the rest are estimates until you compare. Suggestions describe the product only.</p>
    </section>
  );
}
