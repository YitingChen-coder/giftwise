"use client";

import { useEffect, useState } from "react";
import { daysUntilChristmas } from "@/lib/giftList";
import Icon, { type IconName } from "./Icon";

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "pen", title: "Describe them", text: "Who it's for, your budget, and a sentence about what they like." },
  { icon: "shield", title: "Get ideas you can check", text: "Five ideas within budget. Each shows which of your words it rests on; invented details are removed." },
  { icon: "tag", title: "Compare real prices", text: "Live prices from real stores, with used and look-alike listings kept out, and whether today's price is good." },
];

/**
 * The first screen for new visitors: what GiftWise does, and the two ways to start. Nothing to fill in here,
 * so a first-time shopper sees one decision at a time (tester feedback: "so much is presented at once").
 */
export default function Landing({ onFind, onKnow }: { onFind: () => void; onKnow: () => void }) {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(daysUntilChristmas()), []);

  return (
    <div className="space-y-16 sm:space-y-20">
      <section aria-labelledby="landing-title" className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          <Icon name="sparkles" className="h-3.5 w-3.5 text-gold" /> Holiday gift finder
          {days !== null && days <= 60 && (
            <span className="font-medium normal-case tracking-normal text-burgundy">· {days === 0 ? "it's Christmas!" : `${days} days to Christmas`}</span>
          )}
        </p>
        <h1 id="landing-title" className="mt-5 font-display text-[2.6rem] leading-[1.04] tracking-tight text-forest sm:text-6xl">
          Find a gift they&apos;ll love, <span className="italic text-burgundy">at a price that makes sense.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          AI gift ideas you can check, and honest prices from real stores. Start where you are:
        </p>

        <div className="mt-9 grid gap-4 text-left sm:grid-cols-2">
          <ChoiceCard
            onClick={onFind}
            icon="gift"
            title="Help me find a gift"
            text="Describe the person. Get five ideas, each tied to what you said."
            cta="Find gift ideas"
            primary
          />
          <ChoiceCard
            onClick={onKnow}
            icon="tag"
            title="I know what I want"
            text="Type the product. See the best price across stores, and whether it's a good deal."
            cta="Compare prices"
          />
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-5xl">
        <h2 id="how" className="text-center font-display text-3xl text-forest">
          How it works
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest/8 text-forest" aria-hidden>
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-charcoal">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="honest" className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-2">
        <div>
          <h2 id="honest" className="font-display text-3xl text-forest">
            Not just a price. Whether it&apos;s a good one.
          </h2>
          <p className="mt-3 leading-relaxed text-muted">
            We compare the same item across stores, keep resale and look-alike listings out of the comparison, and tell
            you how today&apos;s best price compares with what the other stores charge. No made-up price history.
          </p>
          <button type="button" onClick={onKnow} className="btn btn-secondary mt-5">
            Try it with a product <Icon name="arrowRight" />
          </button>
        </div>
        <figure aria-label="Example of a price result" className="card overflow-hidden">
          <figcaption className="border-b border-line px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Example result</figcaption>
          <div className="flex items-center gap-4 p-5">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-ivory text-muted/70 ring-1 ring-line" aria-hidden>
              <Icon name="bag" className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-burgundy">Best price</p>
              <p className="text-lg font-semibold text-charcoal">$24.97 at Walmart</p>
              <p className="truncate text-sm text-muted">Fiskars Ergonomic Garden Tool Set, 3 piece</p>
            </div>
          </div>
          <p className="flex items-start gap-2 border-t border-line bg-forest/5 px-5 py-3 text-sm text-forest">
            <Icon name="check" className="mt-0.5 h-4 w-4" /> Good price: 13% below the typical price ($28.70) across 4 stores today.
          </p>
          <p className="flex items-start gap-2 px-5 py-3 text-sm text-muted">
            <span className="mt-0.5 shrink-0 whitespace-nowrap rounded bg-burgundy/10 px-1.5 py-0.5 text-[10px] font-semibold text-burgundy">Resale / used</span>
            An $18 eBay listing is shown, but kept out of the best price.
          </p>
        </figure>
      </section>
    </div>
  );
}

function ChoiceCard({
  onClick,
  icon,
  title,
  text,
  cta,
  primary,
}: {
  onClick: () => void;
  icon: IconName;
  title: string;
  text: string;
  cta: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-full flex-col rounded-3xl p-6 text-left transition hover:-translate-y-0.5 sm:p-7 ${
        primary ? "bg-forest text-ivory shadow-xl shadow-forest/20" : "card hover:shadow-lg"
      }`}
    >
      <span className={`grid h-12 w-12 place-items-center rounded-2xl ${primary ? "bg-gold text-forest" : "bg-forest/8 text-forest"}`} aria-hidden>
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <span className={`mt-4 font-display text-2xl ${primary ? "" : "text-forest"}`}>{title}</span>
      <span className={`mt-1.5 flex-1 text-sm leading-relaxed ${primary ? "text-ivory/80" : "text-muted"}`}>{text}</span>
      <span className={`mt-5 inline-flex items-center gap-2 font-semibold ${primary ? "text-gold" : "text-burgundy"}`}>
        {cta} <Icon name="arrowRight" className="h-4 w-4 transition group-hover:translate-x-1" />
      </span>
    </button>
  );
}
