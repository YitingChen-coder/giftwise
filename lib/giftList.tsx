"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * The gift list: ideas and products the shopper saved, grouped by person.
 * Saved in this browser only (localStorage). Nothing is sent to a server.
 */
export type ListStatus = "idea" | "bought" | "wrapped";
export type ListItem = {
  id: string;
  person: string;
  name: string;
  category?: string;
  estPrice?: number;
  price?: number;
  priceText?: string;
  store?: string;
  link?: string;
  thumbnail?: string;
  note?: string;
  status: ListStatus;
  addedAt: number;
};
export type NewItem = Omit<ListItem, "id" | "status" | "addedAt">;

type Stored = { items: ListItem[]; budgets: Record<string, number> };
const KEY = "giftwise:list:v1";
const STATUSES: ListStatus[] = ["idea", "bought", "wrapped"];

export const personKey = (p: string) => p.trim().toLowerCase();
const itemKey = (person: string, name: string) => `${personKey(person)}|${name.trim().toLowerCase()}`;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 100000 ? v : undefined);
/** Only http(s) links are kept, so a tampered entry can't turn into a javascript: link. */
const safeUrl = (v: unknown) => {
  const s = str(v, 2000);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
};

function sanitize(raw: unknown): Stored {
  const out: Stored = { items: [], budgets: {} };
  if (!raw || typeof raw !== "object") return out;
  const r = raw as { items?: unknown; budgets?: unknown };
  if (Array.isArray(r.items)) {
    for (const it of r.items.slice(0, 200)) {
      if (!it || typeof it !== "object") continue;
      const i = it as Record<string, unknown>;
      const person = str(i.person, 80)?.trim();
      const name = str(i.name, 160)?.trim();
      if (!person || !name) continue;
      out.items.push({
        id: str(i.id, 40) || Math.random().toString(36).slice(2),
        person,
        name,
        category: str(i.category, 20),
        estPrice: num(i.estPrice),
        price: num(i.price),
        priceText: str(i.priceText, 30),
        store: str(i.store, 80),
        link: safeUrl(i.link),
        thumbnail: safeUrl(i.thumbnail),
        note: str(i.note, 600),
        status: STATUSES.includes(i.status as ListStatus) ? (i.status as ListStatus) : "idea",
        addedAt: num(i.addedAt) ?? Date.now(),
      });
    }
  }
  if (r.budgets && typeof r.budgets === "object") {
    for (const [k, v] of Object.entries(r.budgets as Record<string, unknown>).slice(0, 50)) {
      const n = num(v);
      if (n) out.budgets[personKey(k).slice(0, 80)] = n;
    }
  }
  return out;
}

type Ctx = {
  items: ListItem[];
  budgets: Record<string, number>;
  ready: boolean;
  isOpen: boolean;
  setOpen: (o: boolean) => void;
  find: (person: string, name: string) => ListItem | undefined;
  /** Adds the item, or merges the patch into the one already saved for this person and name. */
  upsert: (item: NewItem, budget?: number) => void;
  update: (id: string, patch: Partial<ListItem>) => void;
  /** Updates an already saved item's price info; does nothing if it isn't saved. */
  refresh: (person: string, name: string, patch: Partial<ListItem>) => void;
  remove: (id: string) => void;
  setBudget: (person: string, budget: number) => void;
  clear: () => void;
  people: string[];
};

const GiftListContext = createContext<Ctx | null>(null);

export function GiftListProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Stored>({ items: [], budgets: {} });
  const [ready, setReady] = useState(false);
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setData(sanitize(JSON.parse(raw)));
    } catch {
      /* private mode or bad data: start empty */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: the list still works for this visit */
    }
  }, [data, ready]);

  const find = useCallback(
    (person: string, name: string) => data.items.find((i) => itemKey(i.person, i.name) === itemKey(person, name)),
    [data.items],
  );

  const upsert = useCallback((item: NewItem, budget?: number) => {
    setData((d) => {
      const k = itemKey(item.person, item.name);
      const existing = d.items.find((i) => itemKey(i.person, i.name) === k);
      const pk = personKey(item.person);
      const budgets = budget && !d.budgets[pk] ? { ...d.budgets, [pk]: budget } : d.budgets;
      if (existing) {
        const patch = Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined));
        return { budgets, items: d.items.map((i) => (i.id === existing.id ? { ...i, ...patch } : i)) };
      }
      const created: ListItem = { ...item, id: Math.random().toString(36).slice(2, 10), status: "idea", addedAt: Date.now() };
      return { budgets, items: [...d.items, created] };
    });
  }, []);

  const update = useCallback(
    (id: string, patch: Partial<ListItem>) => setData((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
    [],
  );

  const refresh = useCallback((person: string, name: string, patch: Partial<ListItem>) => {
    setData((d) => {
      const k = itemKey(person, name);
      if (!d.items.some((i) => itemKey(i.person, i.name) === k)) return d;
      return { ...d, items: d.items.map((i) => (itemKey(i.person, i.name) === k ? { ...i, ...patch } : i)) };
    });
  }, []);

  const remove = useCallback((id: string) => setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })), []);
  const setBudget = useCallback(
    (person: string, budget: number) => setData((d) => ({ ...d, budgets: { ...d.budgets, [personKey(person)]: budget } })),
    [],
  );
  const clear = useCallback(() => setData({ items: [], budgets: {} }), []);

  const people = useMemo(() => {
    const seen = new Map<string, string>();
    for (const i of data.items) if (!seen.has(personKey(i.person))) seen.set(personKey(i.person), i.person);
    return [...seen.values()];
  }, [data.items]);

  const value = useMemo(
    () => ({ items: data.items, budgets: data.budgets, ready, isOpen, setOpen, find, upsert, update, refresh, remove, setBudget, clear, people }),
    [data, ready, isOpen, find, upsert, update, refresh, remove, setBudget, clear, people],
  );
  return <GiftListContext.Provider value={value}>{children}</GiftListContext.Provider>;
}

export function useGiftList() {
  const ctx = useContext(GiftListContext);
  if (!ctx) throw new Error("useGiftList must be used inside GiftListProvider");
  return ctx;
}

/** What an item costs for list totals: the store price when we have one, else the AI estimate. */
export const itemCost = (i: ListItem) => i.price ?? i.estPrice ?? 0;

export function daysUntilChristmas(now = new Date()) {
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (now > new Date(now.getFullYear(), 11, 25, 23, 59)) xmas = new Date(now.getFullYear() + 1, 11, 25);
  return Math.ceil((xmas.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
}

export function listAsText(items: ListItem[], budgets: Record<string, number>) {
  const groups = new Map<string, ListItem[]>();
  for (const i of items) groups.set(personKey(i.person), [...(groups.get(personKey(i.person)) ?? []), i]);
  const lines = ["My gift list (from GiftWise)", ""];
  for (const [k, group] of groups) {
    const total = group.reduce((s, i) => s + itemCost(i), 0);
    lines.push(`${group[0].person}${budgets[k] ? ` (budget $${budgets[k]}, planned $${Math.round(total)})` : ""}`);
    for (const i of group) {
      const mark = i.status === "idea" ? "[ ]" : "[x]";
      const price = i.priceText ? ` ${i.priceText}${i.store ? ` at ${i.store}` : ""}` : i.estPrice ? ` ~$${i.estPrice}` : "";
      lines.push(`  ${mark} ${i.name}${price}${i.status === "wrapped" ? " (wrapped)" : ""}${i.link ? `\n      ${i.link}` : ""}`);
      if (i.note) lines.push(`      Card: "${i.note}"`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
