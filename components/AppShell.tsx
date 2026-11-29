"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GiftListProvider, daysUntilChristmas, useGiftList } from "@/lib/giftList";
import GiftFinder, { type Preset } from "./GiftFinder";
import KnowPath from "./KnowPath";
import GiftListDrawer from "./GiftListDrawer";

export type Mode = "find" | "know";
export type View = "home" | "results";
/** Where the shopper is. Each change is a browser history entry, so the Back button works like on any shop. */
export type Nav = { mode: Mode; find: View; know: View };
const START: Nav = { mode: "find", find: "home", know: "home" };

/** Shop-style shortcuts under the header: each one fills the gift form (or opens price compare). */
const SHORTCUTS: { label: string; icon: string; preset: Omit<Preset, "n"> }[] = [
  { label: "For Mom", icon: "👩", preset: { recipient: "Mom" } },
  { label: "For Dad", icon: "👨", preset: { recipient: "Dad" } },
  { label: "For Partner", icon: "💞", preset: { recipient: "Partner" } },
  { label: "Under $25", icon: "🏷️", preset: { budget: 25 } },
  { label: "Stocking stuffers", icon: "🧦", preset: { budget: 20, interests: "Small, fun stocking stuffers: little treats, cozy socks, a small gadget." } },
  { label: "Experiences", icon: "🎟️", preset: { interests: "Has enough stuff. Would rather do something memorable than own something new." } },
];

export default function AppShell() {
  return (
    <GiftListProvider>
      <Suspense>
        <Shell />
      </Suspense>
    </GiftListProvider>
  );
}

/** The URL keeps where the shopper is (?v=ideas, ?v=compare, ?v=price), so the browser Back button works like on any shop. */
const toV = (n: Nav) => (n.mode === "find" ? (n.find === "results" ? "ideas" : "") : n.know === "results" ? "price" : "compare");
const fromV = (v: string | null): Nav =>
  v === "ideas"
    ? { mode: "find", find: "results", know: "home" }
    : v === "compare"
      ? { mode: "know", find: "home", know: "home" }
      : v === "price"
        ? { mode: "know", find: "home", know: "results" }
        : START;

function Shell() {
  const params = useSearchParams();
  const nav = fromV(params.get("v"));
  const v = params.get("v");
  // What `go` builds on. Set by `go` right away (the URL updates a moment later), and by Back/Forward through the URL.
  const navRef = useRef(nav);
  useEffect(() => {
    navRef.current = fromV(v);
  }, [v]);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [request, setRequest] = useState<{ q: string; n: number } | null>(null);
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => setDays(daysUntilChristmas()), []);

  /** Move somewhere new: a new history entry, or `replace` the current one. Next.js keeps useSearchParams in sync. */
  const go = useCallback((patch: Partial<Nav>, opts: { replace?: boolean; scroll?: boolean } = {}) => {
    const next = { ...navRef.current, ...patch };
    const v = toV(next);
    const url = v ? `?v=${v}` : window.location.pathname;
    if (opts.replace || v === toV(navRef.current)) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    navRef.current = next;
    if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const searchProduct = (q: string) => {
    setRequest({ q, n: Date.now() });
    go({ mode: "know", know: "results" });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:gap-5 sm:px-6">
          <button type="button" onClick={() => go({ mode: "find", find: "home" })} className="shrink-0 font-display text-2xl tracking-tight text-forest">
            <span className="text-gold">✧</span> GiftWise<span className="text-burgundy">.</span>
          </button>
          <HeaderSearch onSearch={searchProduct} className="hidden flex-1 sm:flex" />
          <ListButton />
        </div>
        <div className="px-4 pb-2.5 sm:hidden">
          <HeaderSearch onSearch={searchProduct} className="flex" />
        </div>
        <nav aria-label="Shop" className="border-t border-line/60 bg-forest text-ivory">
          <ul className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-3 py-1.5 text-sm [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] sm:px-5 lg:[mask-image:none]">
            <li>
              <SubLink active={nav.mode === "find"} onClick={() => go({ mode: "find", find: "home" })}>
                <span aria-hidden>🎁</span> Gift finder
              </SubLink>
            </li>
            <li>
              <SubLink active={nav.mode === "know"} onClick={() => go({ mode: "know", know: "home" })}>
                <span aria-hidden>🏷️</span> Compare prices
              </SubLink>
            </li>
            <li aria-hidden className="mx-1 h-5 w-px shrink-0 bg-ivory/25" />
            {SHORTCUTS.map((s) => (
              <li key={s.label}>
                <SubLink
                  onClick={() => {
                    setPreset({ ...s.preset, n: Date.now() });
                    go({ mode: "find", find: "home" }, { scroll: false });
                  }}
                >
                  <span aria-hidden>{s.icon}</span> {s.label}
                </SubLink>
              </li>
            ))}
            {days !== null && days <= 60 && (
              <li className="ml-auto hidden shrink-0 pl-3 text-xs text-gold 2xl:block">
                🎄 {days === 0 ? "It's Christmas!" : `${days} day${days === 1 ? "" : "s"} to Christmas`}
              </li>
            )}
          </ul>
        </nav>
      </header>

      <main className="relative flex-1">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_85%_0%,rgba(199,165,106,0.25),transparent_55%),radial-gradient(ellipse_at_0%_10%,rgba(22,61,50,0.08),transparent_50%)]"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
          <div hidden={nav.mode !== "find"}>
            <GiftFinder
              view={nav.find}
              preset={preset}
              onKnow={() => go({ mode: "know", know: "home" })}
              onResults={() => go({ find: "results" }, { scroll: false })}
              onHome={() => go({ find: "home" })}
            />
          </div>
          <div hidden={nav.mode !== "know"}>
            <KnowPath
              view={nav.know}
              request={request}
              onResults={() => go({ know: "results" }, { scroll: false })}
              onHome={() => go({ know: "home" })}
              onFind={() => go({ mode: "find", find: "home" })}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-line bg-paper text-xs text-muted">
        <div className="mx-auto max-w-6xl space-y-1.5 px-4 py-7 sm:px-6">
          <p>
            Gift ideas are written by AI (OpenAI). Prices come live from Google Shopping via SerpApi and may exclude shipping and tax.
            Always confirm on the retailer&apos;s site. Your gift list stays in this browser.
          </p>
          <p>GiftWise v2 · a class project for Design, Build, Ship (MPCS 51238). Not affiliated with any retailer; no affiliate links.</p>
        </div>
      </footer>

      <GiftListDrawer />
    </div>
  );
}

function HeaderSearch({ onSearch, className = "" }: { onSearch: (q: string) => void; className?: string }) {
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim().length >= 2) onSearch(q.trim());
      }}
      className={`items-center overflow-hidden rounded-full bg-white ring-1 ring-line focus-within:ring-2 focus-within:ring-forest/40 ${className}`}
    >
      <label className="flex flex-1 items-center">
        <span className="sr-only">Search a product to compare prices</span>
        <span aria-hidden className="pl-4 text-muted">
          🔍
        </span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={120}
          placeholder="Search any gift to compare prices, e.g. Bodum French press"
          className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-charcoal placeholder:text-muted focus:outline-none"
        />
      </label>
      <button type="submit" disabled={q.trim().length < 2} className="m-1 shrink-0 rounded-full bg-burgundy px-4 py-1.5 text-sm font-semibold text-ivory hover:bg-[#7a1f2e] disabled:opacity-60">
        Search
      </button>
    </form>
  );
}

function SubLink({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition ${
        active ? "bg-ivory font-semibold text-forest" : "text-ivory/90 hover:bg-white/10 hover:text-ivory"
      }`}
    >
      {children}
    </button>
  );
}

function ListButton() {
  const list = useGiftList();
  const n = list.items.length;
  return (
    <button
      type="button"
      onClick={() => list.setOpen(true)}
      className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-burgundy ring-1 ring-burgundy/25 transition hover:bg-burgundy/5 sm:ml-0"
    >
      <span aria-hidden>{n ? "♥" : "♡"}</span>
      Gift list
      <span
        key={n}
        className={`grid min-w-6 place-items-center rounded-full px-1.5 text-xs ${n ? "bg-burgundy text-ivory animate-[pop_.3s_ease-out]" : "bg-line/70 text-muted"}`}
      >
        {list.ready ? n : 0}
      </span>
      <span className="sr-only"> saved gifts. Open the list</span>
    </button>
  );
}
