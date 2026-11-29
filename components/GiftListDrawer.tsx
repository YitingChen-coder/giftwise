"use client";

import { useEffect, useRef, useState } from "react";
import { daysUntilChristmas, itemCost, listAsText, personKey, useGiftList, type ListItem, type ListStatus } from "@/lib/giftList";
import { personLabel, styleFor } from "./categories";
import { money } from "./Offers";

const STATUS: { key: ListStatus; label: string; icon: string }[] = [
  { key: "idea", label: "Idea", icon: "💡" },
  { key: "bought", label: "Bought", icon: "🛍️" },
  { key: "wrapped", label: "Wrapped", icon: "🎀" },
];

/** The gift list as a side panel: grouped by person, with budget progress and a shopping status per gift. */
export default function GiftListDrawer() {
  const list = useGiftList();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => setDays(daysUntilChristmas()), []);

  const { isOpen, setOpen } = list;
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setOpen(false);
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep keyboard focus inside the panel while it's open.
      const f = panelRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, [tabindex]:not([tabindex='-1'])");
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
  }, [isOpen, setOpen]);

  if (!list.isOpen) return null;

  const groups = new Map<string, ListItem[]>();
  for (const i of list.items) groups.set(personKey(i.person), [...(groups.get(personKey(i.person)) ?? []), i]);
  const total = list.items.reduce((s, i) => s + itemCost(i), 0);
  const done = list.items.filter((i) => i.status !== "idea").length;

  async function copy() {
    try {
      await navigator.clipboard.writeText(listAsText(list.items, list.budgets));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-[2px] animate-[fade_.2s_ease-out]" onClick={() => list.setOpen(false)} aria-hidden />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="list-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory shadow-2xl animate-[slide_.25s_ease-out]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-line bg-paper px-5 py-4">
          <div>
            <h2 id="list-title" className="font-display text-2xl text-forest">
              Your gift list
            </h2>
            <p className="text-xs text-muted">
              Saved on this device only{days !== null && days <= 40 ? ` · ${days} day${days === 1 ? "" : "s"} until Christmas` : ""}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => list.setOpen(false)}
            aria-label="Close gift list"
            className="grid h-9 w-9 place-items-center rounded-full text-xl text-muted hover:bg-line/50 hover:text-charcoal"
          >
            ×
          </button>
        </header>

        {list.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="text-5xl" aria-hidden>
              🎁
            </span>
            <p className="font-display text-xl text-forest">Nothing saved yet</p>
            <p className="text-sm text-muted">
              Tap <span className="font-semibold text-burgundy">♡ Save</span> on any idea or price to keep it here. Then track what you&apos;ve
              bought and wrapped, person by person.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 border-b border-line px-5 py-4 text-center">
              <Stat label="gifts" value={String(list.items.length)} />
              <Stat label="bought" value={`${done}/${list.items.length}`} />
              <Stat label="planned" value={money(Math.round(total))} />
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {[...groups.entries()].map(([k, items]) => (
                <PersonGroup key={k} items={items} budget={list.budgets[k]} />
              ))}
            </div>
            <footer className="flex items-center justify-between gap-3 border-t border-line bg-paper px-5 py-3">
              <button type="button" onClick={copy} className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-ivory hover:bg-forest-soft">
                {copied ? "Copied ✓" : "Copy list"}
              </button>
              {confirmClear ? (
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-muted">Clear everything?</span>
                  <button
                    type="button"
                    onClick={() => {
                      list.clear();
                      setConfirmClear(false);
                    }}
                    className="font-semibold text-burgundy hover:underline"
                  >
                    Yes, clear
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="text-muted hover:underline">
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmClear(true)} className="text-sm text-muted hover:text-burgundy hover:underline">
                  Clear list
                </button>
              )}
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white py-2 ring-1 ring-line">
      <p className="font-display text-xl text-forest">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

function PersonGroup({ items, budget }: { items: ListItem[]; budget?: number }) {
  const total = items.reduce((s, i) => s + itemCost(i), 0);
  const over = budget ? total > budget : false;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-lg text-charcoal">{personLabel(items[0].person)}</h3>
        <p className={`text-xs ${over ? "font-semibold text-burgundy" : "text-muted"}`}>
          {money(Math.round(total))}
          {budget ? ` of ${money(budget)} budget` : " planned"}
        </p>
      </div>
      {budget ? (
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/70" aria-hidden>
          <div className={`h-full rounded-full ${over ? "bg-burgundy" : "bg-forest"}`} style={{ width: `${Math.min(100, (total / budget) * 100)}%` }} />
        </div>
      ) : null}
      {over && <p className="mt-1 text-xs text-burgundy">Over budget. Each idea fits on its own; together they don&apos;t.</p>}
      <ul className="mt-3 space-y-2">
        {items.map((i) => (
          <ListRow key={i.id} item={i} />
        ))}
      </ul>
    </section>
  );
}

function ListRow({ item: i }: { item: ListItem }) {
  const list = useGiftList();
  const s = styleFor(i.category);
  return (
    <li className={`rounded-2xl bg-white p-3 ring-1 ring-line ${i.status !== "idea" ? "opacity-90" : ""}`}>
      <div className="flex gap-3">
        {i.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={i.thumbnail} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain ring-1 ring-line" />
        ) : (
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl ${s.tile}`} aria-hidden>
            {s.emoji}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-sm font-semibold leading-snug text-charcoal ${i.status === "wrapped" ? "line-through decoration-gold/70" : ""}`}>{i.name}</p>
            <button
              type="button"
              onClick={() => list.remove(i.id)}
              aria-label={`Remove ${i.name}`}
              className="-mr-1 -mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:bg-burgundy/10 hover:text-burgundy"
            >
              ×
            </button>
          </div>
          <p className="text-xs text-muted">
            {i.priceText ? (
              <>
                <strong className="text-forest">{i.priceText}</strong>
                {i.store ? ` at ${i.store}` : ""}
              </>
            ) : i.estPrice ? (
              `~${money(i.estPrice)} estimate · compare prices to get a real one`
            ) : null}
            {i.link && (
              <>
                {" · "}
                <a href={i.link} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-burgundy hover:underline">
                  View ↗<span className="sr-only"> (opens in new tab)</span>
                </a>
              </>
            )}
          </p>
        </div>
      </div>
      {i.note && <p className="mt-2 rounded-lg bg-ivory px-3 py-2 font-display text-sm italic text-charcoal">“{i.note}”</p>}
      <div role="radiogroup" aria-label={`Status of ${i.name}`} className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-ivory p-0.5">
        {STATUS.map((st) => (
          <button
            key={st.key}
            type="button"
            role="radio"
            aria-checked={i.status === st.key}
            onClick={() => list.update(i.id, { status: st.key })}
            className={`rounded-full px-2 py-1 text-xs font-medium transition ${
              i.status === st.key ? "bg-forest text-ivory shadow-sm" : "text-muted hover:text-charcoal"
            }`}
          >
            <span aria-hidden>{st.icon}</span> {st.label}
          </button>
        ))}
      </div>
    </li>
  );
}
