"use client";

import { useState } from "react";
import { GiftListProvider, useGiftList } from "@/lib/giftList";
import GiftFinder from "./GiftFinder";
import KnowPath from "./KnowPath";
import GiftListDrawer from "./GiftListDrawer";

type Mode = "find" | "know";
const MODES: { key: Mode; label: string; short: string }[] = [
  { key: "find", label: "Help me find a gift", short: "Find a gift" },
  { key: "know", label: "I know what I want", short: "I know what I want" },
];

export default function AppShell() {
  return (
    <GiftListProvider>
      <Shell />
    </GiftListProvider>
  );
}

function Shell() {
  const [mode, setMode] = useState<Mode>("find");
  const goTo = (m: Mode) => {
    setMode(m);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => goTo("find")} className="shrink-0 font-display text-2xl tracking-tight text-forest">
            <span className="text-gold">✧</span> GiftWise<span className="text-burgundy">.</span>
          </button>
          <nav aria-label="How do you want to start?" className="mx-auto hidden rounded-full bg-white p-1 ring-1 ring-line sm:flex">
            <ModeTabs mode={mode} onChange={goTo} />
          </nav>
          <ListButton />
        </div>
        <nav aria-label="How do you want to start?" className="flex border-t border-line/60 px-4 py-1.5 sm:hidden">
          <ModeTabs mode={mode} onChange={goTo} small />
        </nav>
      </header>

      <main className="relative flex-1">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_85%_0%,rgba(199,165,106,0.25),transparent_55%),radial-gradient(ellipse_at_0%_10%,rgba(22,61,50,0.08),transparent_50%)]"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <div hidden={mode !== "find"}>
            <GiftFinder onKnow={() => goTo("know")} />
          </div>
          <div hidden={mode !== "know"}>
            <KnowPath />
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

function ModeTabs({ mode, onChange, small }: { mode: Mode; onChange: (m: Mode) => void; small?: boolean }) {
  return (
    <>
      {MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          aria-current={mode === m.key ? "page" : undefined}
          onClick={() => onChange(m.key)}
          className={`rounded-full font-semibold transition ${small ? "flex-1 px-3 py-1.5 text-sm" : "px-4 py-1.5 text-sm"} ${
            mode === m.key ? "bg-forest text-ivory shadow-sm" : "text-muted hover:text-forest"
          }`}
        >
          {small ? m.short : m.label}
        </button>
      ))}
    </>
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
