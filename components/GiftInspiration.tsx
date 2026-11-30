"use client";

import { useState } from "react";
import Icon from "./Icon";

type Pick = { icon: string; name: string; why: string; typical: number };
/** Popular picks per person. Prices are typical U.S. prices for the kind of product, not live: "See prices" checks live. */
const PICKS: Record<string, { label: string; who: string; picks: Pick[] }> = {
  mom: {
    label: "Mom",
    who: "Mom",
    picks: [
      { icon: "🛋️", name: "Heated throw blanket", why: "For cozy evenings if she's always cold", typical: 45 },
      { icon: "🌱", name: "Indoor herb garden kit", why: "Fresh herbs on the windowsill", typical: 35 },
      { icon: "🌙", name: "Silk pillowcase", why: "A small luxury she won't buy herself", typical: 30 },
      { icon: "🖼️", name: "Digital photo frame", why: "Family photos, always up to date", typical: 60 },
    ],
  },
  dad: {
    label: "Dad",
    who: "Dad",
    picks: [
      { icon: "🍖", name: "Grill tool set", why: "For the one who runs the grill", typical: 35 },
      { icon: "🌡️", name: "Wireless meat thermometer", why: "Perfect steaks without guessing", typical: 40 },
      { icon: "🥤", name: "Insulated tumbler 20 oz", why: "Coffee stays hot all morning", typical: 30 },
      { icon: "💳", name: "Leather bifold wallet", why: "A classic that lasts", typical: 40 },
    ],
  },
  partner: {
    label: "Partner",
    who: "Partner",
    picks: [
      { icon: "🕯️", name: "Scented candle gift set", why: "Easy, warm, always welcome", typical: 30 },
      { icon: "🧣", name: "Cashmere scarf", why: "Soft, useful, feels special", typical: 60 },
      { icon: "📷", name: "Instant camera", why: "Photos you can hold, together", typical: 70 },
      { icon: "🔊", name: "Portable Bluetooth speaker", why: "Music anywhere you go", typical: 50 },
    ],
  },
  friend: {
    label: "Friend",
    who: "Friend",
    picks: [
      { icon: "🍵", name: "Tea sampler gift set", why: "A little ritual for slow mornings", typical: 20 },
      { icon: "🎲", name: "Catan board game", why: "For game nights together", typical: 45 },
      { icon: "🧦", name: "Cozy socks gift set", why: "Small, cheerful, always used", typical: 20 },
      { icon: "🪴", name: "Ceramic plant pot set", why: "For a friend with a green thumb", typical: 25 },
    ],
  },
  coworker: {
    label: "Coworker",
    who: "Coworker",
    picks: [
      { icon: "☕", name: "Ceramic coffee mug", why: "Safe, useful, under $20", typical: 15 },
      { icon: "🌵", name: "Small desk succulent", why: "Brightens a desk, no fuss", typical: 20 },
      { icon: "📓", name: "Hardcover notebook", why: "For meeting notes and ideas", typical: 15 },
      { icon: "🧴", name: "Hand cream gift set", why: "A small treat for winter", typical: 20 },
    ],
  },
  kids: {
    label: "Kids",
    who: "my niece or nephew",
    picks: [
      { icon: "🧱", name: "LEGO Classic creative box", why: "Hours of building", typical: 35 },
      { icon: "🔬", name: "Kids science kit", why: "Experiments at the kitchen table", typical: 30 },
      { icon: "🎨", name: "Kids art supply set", why: "For the one who draws on everything", typical: 30 },
      { icon: "🧸", name: "Plush stuffed animal", why: "A classic for younger kids", typical: 20 },
    ],
  },
};

/** "Gift inspiration": popular picks by who it's for, with typical prices; each can be price-checked live. */
export default function GiftInspiration({ onCheckPrice, onStartFor }: { onCheckPrice: (name: string) => void; onStartFor: (who: string) => void }) {
  const [tab, setTab] = useState<keyof typeof PICKS>("mom");
  const cur = PICKS[tab];
  return (
    <section aria-labelledby="inspo" className="space-y-4">
      <div>
        <h2 id="inspo" className="font-display text-3xl text-forest">
          Gift inspiration
        </h2>
        <p className="text-sm text-muted">Popular picks by who it&apos;s for. Prices are typical; tap a gift to see today&apos;s real prices.</p>
      </div>
      <div role="tablist" aria-label="Who it's for" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {(Object.keys(PICKS) as (keyof typeof PICKS)[]).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            aria-controls="inspo-panel"
            onClick={() => setTab(k)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              tab === k ? "border-forest bg-forest text-ivory" : "border-line bg-white text-charcoal hover:border-forest/50"
            }`}
          >
            For {PICKS[k].label}
          </button>
        ))}
      </div>
      <div id="inspo-panel" role="tabpanel" aria-label={`Gifts for ${cur.label}`}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cur.picks.map((p) => (
            <li key={p.name}>
              <button
                type="button"
                onClick={() => onCheckPrice(p.name)}
                className="card group flex h-full w-full flex-col p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span aria-hidden className="grid aspect-[4/3] w-full place-items-center rounded-xl bg-ivory text-5xl ring-1 ring-line/60 transition group-hover:bg-gold/15">
                  {p.icon}
                </span>
                <span className="mt-3 text-sm font-semibold leading-snug text-charcoal">{p.name}</span>
                <span className="mt-0.5 flex-1 text-xs leading-snug text-muted">{p.why}</span>
                <span className="mt-2 text-sm">
                  <strong className="text-charcoal">~${p.typical}</strong> <span className="text-xs text-muted">typical</span>
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-burgundy">
                  See prices <Icon name="arrowRight" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => onStartFor(cur.who)} className="btn btn-secondary mt-4">
          <Icon name="sparkles" /> Get ideas picked for your {cur.label.toLowerCase()} instead
        </button>
      </div>
    </section>
  );
}
