"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GiftIdea, Preferences, Profile, RecommendResponse } from "@/lib/types";
import { daysUntilChristmas, useGiftList } from "@/lib/giftList";
import ProfileCard from "./ProfileCard";
import Inspire, { type QuizResult, type THEMES } from "./Inspire";
import IdeaCard from "./IdeaCard";
import { Spinner, isComparable, money, storeName, type OfferState } from "./Offers";
import { forWhom, styleFor } from "./categories";
import Icon, { type IconName } from "./Icon";
import Crumbs from "./Crumbs";
import type { View } from "./AppShell";
import type { SimilarItem } from "@/lib/similar";

const RECIPIENTS = [
  { label: "Partner", icon: "💞" },
  { label: "Mom", icon: "👩" },
  { label: "Dad", icon: "👨" },
  { label: "Friend", icon: "🤝" },
  { label: "Sibling", icon: "👫" },
  { label: "Coworker", icon: "💼" },
];
const BUDGETS = [25, 50, 100, 200];
const OCCASIONS = ["Christmas", "Hanukkah", "Birthday", "Secret Santa", "Thank-you gift"];
const REFINES = ["A bit cheaper", "More practical", "More personal", "An experience, not a thing"];
const EXAMPLES = [
  "Loves baking and plants, just moved into a small apartment, drinks a lot of tea.",
  "Into hiking and film photography. Already has a good camera.",
  "Always cold, reads mystery novels, works from home.",
];
const PROMISES: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Reasons you can check", text: "Every idea shows which of your words it rests on. Invented details get removed." },
  { icon: "tag", title: "Real prices, honest verdict", text: "Live prices from real stores, and whether today's best one is actually good." },
  { icon: "heart", title: "A list that keeps up", text: "Save ideas per person, track bought and wrapped, and stay on budget." },
];

const chip = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all ${
    active ? "border-forest bg-forest text-ivory shadow-sm" : "border-line bg-white text-charcoal hover:-translate-y-px hover:border-forest/50 hover:shadow-sm"
  }`;

/** A shortcut from the top bar ("For Mom", "Under $25"…) that fills in part of the form. `n` makes each click new. */
export type Preset = { recipient?: string; budget?: number; interests?: string; n: number };
type Sort = "match" | "low" | "high";

/** A recipient has to be words ("my sister", "a friend who's 46"), not just a number. */
const looksLikePerson = (r: string) => /\p{L}{2,}/u.test(r);

export default function GiftFinder({
  view,
  preset,
  onKnow,
  onResults,
  onHome,
}: {
  view: View;
  preset: Preset | null;
  onKnow: () => void;
  onResults: () => void;
  onHome: () => void;
}) {
  const list = useGiftList();
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [recipient, setRecipient] = useState("");
  const [budget, setBudget] = useState<string>("50");
  const [occasion, setOccasion] = useState("Christmas");
  const [interests, setInterests] = useState("");

  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [editing, setEditing] = useState(false);
  const [ideas, setIdeas] = useState<GiftIdea[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refinement, setRefinement] = useState("");
  const [lastRefine, setLastRefine] = useState("");
  const [moreState, setMoreState] = useState<"idle" | "loading" | "error">("idle");
  const [offers, setOffers] = useState<Record<string, OfferState>>({});
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileDirty, setProfileDirty] = useState(false);
  const [check, setCheck] = useState<Pick<RecommendResponse, "grounding" | "coverage"> | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<Sort>("match");
  const recipientRef = useRef<HTMLInputElement>(null);
  const showResults = !!prefs && view === "results";
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(daysUntilChristmas()), []);

  // Top-bar shortcuts: fill what they set, then point at the first thing still missing.
  useEffect(() => {
    if (!preset) return;
    if (preset.recipient) setRecipient(preset.recipient);
    if (preset.budget) setBudget(String(preset.budget));
    if (preset.interests) setInterests(preset.interests);
    setError("");
    setEditing(false);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      const needsWho = !(preset.recipient || recipient);
      (needsWho ? recipientRef.current : textRef.current)?.focus({ preventScroll: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);
  const resultsRef = useRef<HTMLDivElement>(null);
  const toResults = () => requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  async function requestIdeas(p: Preferences, refine?: string, withProfile?: Profile) {
    setLoading(true);
    setError("");
    if (!refine) toResults();
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(refine ? { prefs: p, previous: ideas.slice(-20), refinement: refine, profile: withProfile } : { prefs: p, profile: withProfile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      const r = data as RecommendResponse;
      setPrefs(p);
      setEditing(false);
      setIdeas(r.ideas);
      setProfile(r.profile);
      setProfileDirty(false);
      setCheck({ grounding: r.grounding, coverage: r.coverage });
      setOpen(null);
      setMoreState("idle");
      setRefinement("");
      setLastRefine(refine ?? (withProfile ? "Updated tags" : ""));
      if (!refine && !withProfile) {
        setFilter("all");
        setSort("match");
      }
      onResults();
      toResults();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (!prefs || editing) requestAnimationFrame(() => document.getElementById("form-error")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!prefs || moreState === "loading") return;
    setMoreState("loading");
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefs, previous: ideas.slice(-20), more: true, profile: profile ?? undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const r = data as RecommendResponse;
      const shown = new Set(ideas.map((i) => i.name.toLowerCase()));
      setIdeas((cur) => [...cur, ...r.ideas.filter((i) => !shown.has(i.name.toLowerCase()))]);
      setMoreState("idle");
    } catch {
      setMoreState("error");
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const b = Number(budget);
    if (!recipient.trim()) return setError("Who is the gift for?");
    if (!looksLikePerson(recipient)) return setError("Who is it for? Use words, like “my sister” or “a friend who's 46”.");
    if (!Number.isFinite(b) || b < 5 || b > 2000) return setError("Please enter a budget between $5 and $2,000.");
    if (interests.trim().length < 3) return setError("Tell us a little about them: hobbies, what they like, anything.");
    requestIdeas({ recipient: recipient.trim(), budget: b, interests: interests.trim(), occasion });
  }

  async function compare(idea: GiftIdea, retry = false) {
    const key = idea.searchQuery;
    if (!retry) setOpen((cur) => (cur === key ? null : key));
    if (!prefs || offers[key]?.status === "done" || offers[key]?.status === "loading") return;
    setOffers((o) => ({ ...o, [key]: { status: "loading" } }));
    try {
      const res = await fetch(`/api/offers?${new URLSearchParams({ q: key, max: String(prefs.budget), idea: idea.name })}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't load prices.");
      setOffers((o) => ({ ...o, [key]: { status: "done", data } }));
      // If this idea is already on the gift list, give it the real price we just found.
      const best = (data as { offers: Parameters<typeof isComparable>[0][] }).offers.find(isComparable);
      if (best) list.refresh(prefs.recipient, idea.name, { price: best.price, priceText: best.priceText, store: storeName(best), link: best.link, thumbnail: best.thumbnail });
    } catch (e) {
      setOffers((o) => ({ ...o, [key]: { status: "error", message: e instanceof Error ? e.message : "Couldn't load prices." } }));
    }
  }

  /** "Similar" -> pick one: it joins the list right after the idea it came from, and its prices open. */
  function addSimilar(parent: GiftIdea, item: SimilarItem) {
    const existing = ideas.find((i) => i.name.toLowerCase() === item.name.toLowerCase());
    if (existing) {
      if (open !== existing.searchQuery) compare(existing);
      return;
    }
    const idea: GiftIdea = {
      name: item.name,
      why: item.note,
      estPrice: item.estPrice,
      searchQuery: item.searchQuery,
      category: parent.category,
      covers: parent.covers,
      evidence: parent.evidence,
      similarTo: { name: parent.name, angle: item.angle },
      icon: item.icon,
    };
    setIdeas((cur) => {
      const at = cur.findIndex((i) => i.name === parent.name);
      return at < 0 ? [...cur, idea] : [...cur.slice(0, at + 1), idea, ...cur.slice(at + 1)];
    });
    compare(idea);
  }

  function startOver() {
    setPrefs(null);
    setEditing(false);
    setIdeas([]);
    setOffers({});
    setOpen(null);
    setError("");
    setLastRefine("");
    setProfile(null);
    setProfileDirty(false);
    setCheck(null);
    setRecipient("");
    setInterests("");
    onHome();
  }

  function applyTheme(t: (typeof THEMES)[number]) {
    setInterests(t.text);
    if ("budget" in t) setBudget(String(t.budget));
    setError("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    textRef.current?.focus({ preventScroll: true });
  }

  function onQuizDone(r: QuizResult) {
    setRecipient(r.recipient);
    setBudget(String(r.budget));
    setInterests(r.interests);
    setProfile(null);
    requestIdeas({ recipient: r.recipient, budget: r.budget, interests: r.interests, occasion });
  }

  const firstLoad = loading && !showResults;

  const priceOf = (i: GiftIdea) => {
    const o = offers[i.searchQuery];
    return (o?.status === "done" ? o.data.offers.find(isComparable)?.price : undefined) ?? i.estPrice;
  };
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of ideas) if (i.category) m.set(i.category, (m.get(i.category) ?? 0) + 1);
    return [...m.entries()];
  }, [ideas]);
  const activeFilter = cats.some(([c]) => c === filter) ? filter : "all";
  const shown = useMemo(() => {
    const f = activeFilter === "all" ? ideas : ideas.filter((i) => i.category === activeFilter);
    return sort === "match" ? f : [...f].sort((a, b) => (sort === "low" ? priceOf(a) - priceOf(b) : priceOf(b) - priceOf(a)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ideas, activeFilter, sort, offers]);

  const form = (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={() => error && setError("")}
      onClickCapture={(e) => {
        if (error && (e.target as HTMLElement).closest("button[type=button]")) setError("");
      }}
      className="scroll-mt-44 overflow-hidden rounded-3xl bg-paper shadow-[0_20px_60px_-24px_rgba(22,61,50,0.35)] ring-1 ring-line"
    >
      <div className="flex items-center justify-between gap-3 bg-forest px-5 py-4 text-ivory sm:px-7">
        <p className="font-display text-xl">{editing ? "Change the details" : "Tell us about them"}</p>
        {editing ? (
          <button type="button" onClick={() => setEditing(false)} className="text-sm text-ivory/75 hover:text-ivory hover:underline">
            Cancel
          </button>
        ) : (
          <span className="text-xs text-ivory/70">About 1 minute</span>
        )}
      </div>
      <div className="space-y-6 p-5 sm:p-7">
        <fieldset>
          <legend className="text-sm font-semibold text-charcoal">Who is it for?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {RECIPIENTS.map((r) => (
              <button type="button" key={r.label} onClick={() => setRecipient(r.label)} aria-pressed={recipient === r.label} className={chip(recipient === r.label)}>
                {r.label}
              </button>
            ))}
          </div>
          <label className="mt-2.5 block">
            <span className="sr-only">Someone else</span>
            <input
              ref={recipientRef}
              value={RECIPIENTS.some((r) => r.label === recipient) ? "" : recipient}
              onChange={(e) => setRecipient(e.target.value)}
              maxLength={80}
              placeholder="Someone else? e.g. my sister, or my 12-year-old nephew"
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-muted/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
          </label>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-charcoal">Budget</legend>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {BUDGETS.map((b) => (
              <button type="button" key={b} onClick={() => setBudget(String(b))} aria-pressed={budget === String(b)} className={chip(budget === String(b))}>
                ${b}
              </button>
            ))}
            <label className="flex items-center rounded-full border border-line bg-white pl-3.5 pr-1 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/15">
              <span className="text-sm text-muted">up to $</span>
              <input
                type="number"
                inputMode="numeric"
                min={5}
                max={2000}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                aria-label="Maximum budget in US dollars"
                className="w-16 bg-transparent px-1 py-2 text-sm font-semibold text-charcoal focus:outline-none"
              />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-charcoal">What are they like?</legend>
          <label className="mt-2.5 block">
            <span className="sr-only">About the recipient</span>
            <textarea
              ref={textRef}
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Hobbies, what they love, what they already have…"
              className="w-full resize-none rounded-xl border border-line bg-white px-4 py-3 leading-relaxed text-charcoal placeholder:text-muted/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
            />
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span>Try:</span>
            {EXAMPLES.map((ex, i) => (
              <button type="button" key={i} onClick={() => setInterests(ex)} className="rounded-full bg-ivory px-2.5 py-1 text-forest ring-1 ring-line hover:ring-forest/50">
                {ex.split(",")[0].split(".")[0]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-charcoal">Occasion</legend>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {OCCASIONS.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={occasion === o}
                onClick={() => setOccasion(o)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  occasion === o ? "bg-gold/30 text-forest ring-1 ring-gold" : "bg-ivory text-muted ring-1 ring-line hover:text-charcoal"
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </fieldset>

        {error && (!prefs || editing) && (
          <p id="form-error" role="alert" className="flex items-start gap-2 rounded-xl bg-burgundy/8 px-4 py-3 text-sm text-burgundy ring-1 ring-burgundy/20">
            <span aria-hidden>!</span> {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-burgundy px-8 py-4 text-base font-semibold text-ivory shadow-lg shadow-burgundy/25 transition hover:bg-[#7a1f2e] hover:shadow-xl disabled:opacity-70"
        >
          {loading ? (
            <>
              <Spinner /> Finding ideas…
            </>
          ) : (
            <>
              <Icon name="sparkles" className="h-4 w-4 text-gold transition group-hover:rotate-12" />
              {editing ? "Update gift ideas" : "Find gift ideas"}
            </>
          )}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-10">
      {!showResults && prefs && !loading && (
        <button
          type="button"
          onClick={onResults}
          className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-sm ring-1 ring-gold/60 transition hover:shadow-md"
        >
          <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold/25">
            {ideas[0]?.icon ?? "🎁"}
          </span>
          <span className="flex-1">
            <span className="block font-semibold text-forest">
              Pick up where you left off: {ideas.length} ideas for {forWhom(prefs.recipient)}
            </span>
            <span className="text-xs text-muted">Your ideas and prices are still here.</span>
          </span>
          <span aria-hidden className="text-forest">
            →
          </span>
        </button>
      )}
      {!showResults && (
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="space-y-10">
            <section aria-labelledby="intro">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-forest ring-1 ring-gold/50">
                <Icon name="sparkles" className="h-3.5 w-3.5 text-gold" /> Holiday gift finder
                {days !== null && days <= 60 && <span className="font-medium normal-case tracking-normal text-burgundy">· 🎄 {days === 0 ? "it's Christmas!" : `${days} days to Christmas`}</span>}
              </p>
              <h1 id="intro" className="mt-5 font-display text-[2.6rem] leading-[1.02] tracking-tight text-forest sm:text-6xl">
                Find a gift they&apos;ll love, <span className="italic text-burgundy">at a price that makes sense.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
                Describe the person. Get thoughtful ideas within your budget, then compare what real stores charge today.
              </p>
              <ul className="mt-7 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-1 xl:grid-cols-3">
                {PROMISES.map((p) => (
                  <li key={p.title} className="flex flex-col gap-2 rounded-2xl bg-white/70 p-3 ring-1 ring-line/80 sm:p-3.5 lg:flex-row lg:gap-3 xl:flex-col xl:gap-2">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest/8 text-forest" aria-hidden>
                      <Icon name={p.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold leading-snug text-charcoal sm:text-sm">{p.title}</span>
                      <span className="hidden text-xs leading-relaxed text-muted sm:block">{p.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={onKnow} className="mt-5 text-sm font-medium text-burgundy underline-offset-4 hover:underline">
                Already know what you want? Compare prices →
              </button>
            </section>
            {!loading && <Inspire onTheme={applyTheme} onQuizDone={onQuizDone} />}
          </div>
          <div>{form}</div>
        </div>
      )}

      <div ref={resultsRef} className="scroll-mt-44">
        {firstLoad && <SkeletonList />}

        {showResults && prefs && (
          <div className="space-y-5">
          <Crumbs
            onBack={() => window.history.back()}
            trail={[
              { label: "Home", onClick: onHome },
              { label: "Gift finder", onClick: onHome },
              { label: `Ideas for ${forWhom(prefs.recipient)}` },
            ]}
          />
          <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10">
            <aside className="order-2 lg:order-1 lg:self-stretch">
              <div id="what-we-heard" className="scroll-mt-44 space-y-4 lg:sticky lg:top-32">
              <div className="rounded-3xl bg-forest p-5 text-ivory shadow-lg">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Shopping for</p>
                <p className="mt-1 font-display text-2xl leading-tight">
                  {forWhom(prefs.recipient).replace(/^your /, "Your ")}
                </p>
                <p className="mt-1 text-sm text-ivory/75">
                  Up to {money(prefs.budget)} · {prefs.occasion}
                </p>
                <p className="mt-3 line-clamp-2 text-sm italic text-ivory/80">“{prefs.interests}”</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(true);
                      requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                    }}
                    className="rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium hover:bg-white/25"
                  >
                    Edit details
                  </button>
                  <button type="button" onClick={startOver} className="rounded-full px-3.5 py-1.5 text-sm text-ivory/75 hover:bg-white/10 hover:text-ivory">
                    Someone else
                  </button>
                  <a href="#refine-box" className="rounded-full px-3.5 py-1.5 text-sm text-[#e6cd96] hover:bg-white/10">
                    Not quite right? ↓
                  </a>
                </div>
              </div>
              {check && <CheckLine check={check} />}
              {profile && (
                <ProfileCard
                  profile={profile}
                  ideas={ideas}
                  dirty={profileDirty}
                  loading={loading}
                  onChange={(p) => {
                    setProfile(p);
                    setProfileDirty(true);
                  }}
                  onApply={() => requestIdeas(prefs, undefined, profile)}
                />
              )}
              </div>
            </aside>

            <section aria-labelledby="results" className="order-1 min-w-0 space-y-5 lg:order-2">
              {/* Phones: results first, with a one-line summary; the full card and tags come after the ideas. */}
              {!editing && (
                <div className="flex items-center gap-3 rounded-2xl bg-forest px-4 py-3 text-ivory lg:hidden">
                  <p className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-semibold">{forWhom(prefs.recipient).replace(/^your /, "Your ")}</span>
                    <span className="text-ivory/75">
                      Up to {money(prefs.budget)} · {prefs.occasion}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(true);
                      requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                    }}
                    className="shrink-0 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium hover:bg-white/25"
                  >
                    Edit
                  </button>
                  <a href="#what-we-heard" className="shrink-0 rounded-full px-2 py-1.5 text-sm text-gold">
                    Tags ↓
                  </a>
                </div>
              )}
              {editing && form}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="results" className="font-display text-3xl leading-tight text-forest sm:text-4xl">
                    {ideas.length} ideas for {forWhom(prefs.recipient)}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Tap <strong className="text-forest">Compare prices</strong> for real store prices, and <strong className="text-burgundy">♡ Save</strong> the ones you like.
                  </p>
                </div>
                {lastRefine && (
                  <p role="status" className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-sm text-charcoal">
                    <span className="text-forest">✓</span> Updated: “{lastRefine}”
                  </p>
                )}
              </div>

              {(cats.length > 1 || ideas.length > 1) && (
                <div className="card flex items-center gap-2 p-1.5">
                  <div role="group" aria-label="Filter by kind of gift" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] sm:[mask-image:none]">
                    {[["all", ideas.length] as [string, number], ...cats].map(([c, n]) => {
                      const st = styleFor(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          aria-pressed={activeFilter === c}
                          onClick={() => setFilter(c)}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            activeFilter === c ? "bg-forest text-ivory" : "text-charcoal hover:bg-forest/5"
                          }`}
                        >
                          {c !== "all" && <span aria-hidden className={`h-2 w-2 rounded-full ${st.dot}`} />}
                          {c === "all" ? "All" : st.label}
                          <span className={activeFilter === c ? "text-ivory/80" : "text-muted"}>{n}</span>
                        </button>
                      );
                    })}
                  </div>
                  <label className="flex shrink-0 items-center gap-2 border-l border-line pl-2 text-xs text-muted">
                    <span className="hidden sm:inline">Sort</span>
                    <select
                      aria-label="Sort ideas"
                      value={sort}
                      onChange={(e) => setSort(e.target.value as Sort)}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-charcoal focus:border-forest focus:outline-none"
                    >
                      <option value="match">Best match</option>
                      <option value="low">Lowest price</option>
                      <option value="high">Highest price</option>
                    </select>
                  </label>
                </div>
              )}

              <ol className={`space-y-4 transition-opacity ${loading ? "opacity-50" : ""}`}>
                {shown.map((idea, i) => (
                  <IdeaCard
                    key={idea.searchQuery + idea.name}
                    idea={idea}
                    index={i}
                    prefs={prefs}
                    facts={profile?.facts.map((f) => f.label) ?? []}
                    offers={offers[idea.searchQuery]}
                    isOpen={open === idea.searchQuery}
                    onCompare={() => compare(idea)}
                    onRetry={() => compare(idea, true)}
                    onPickSimilar={(item) => addSimilar(idea, item)}
                  />
                ))}
              </ol>

              {ideas.length < 20 && (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={moreState === "loading" || loading}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-forest shadow-sm ring-1 ring-forest/30 transition hover:bg-forest hover:text-ivory disabled:opacity-60"
                  >
                    {moreState === "loading" ? (
                      <>
                        <Spinner /> Finding 5 different ideas…
                      </>
                    ) : (
                      <>
                        <span aria-hidden className="text-gold">
                          ✦
                        </span>{" "}
                        Show 5 more ideas
                      </>
                    )}
                  </button>
                  {moreState === "error" && (
                    <p role="alert" className="text-sm text-burgundy">
                      Couldn&apos;t load more ideas just now. Please try again.
                    </p>
                  )}
                </div>
              )}

              <div id="refine-box" className="scroll-mt-40">
                <RefineBox id="refine" value={refinement} onChange={setRefinement} loading={loading} error={error} onSubmit={() => requestIdeas(prefs, refinement.trim(), profile ?? undefined)} />
              </div>
            </section>
          </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RefineBox({
  id,
  value,
  onChange,
  onSubmit,
  loading,
  error,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit();
      }}
      className="space-y-3 rounded-3xl bg-paper p-5 ring-1 ring-line"
    >
      <div>
        <label htmlFor={id} className="font-display text-xl text-forest">
          Not quite right?
        </label>
        <p className="text-xs text-muted">Say what to change. We keep what you already told us.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {REFINES.map((r) => (
          <button
            type="button"
            key={r}
            onClick={() => onChange(r)}
            aria-pressed={value === r}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              value === r ? "bg-forest text-ivory" : "bg-ivory text-charcoal ring-1 ring-line hover:ring-forest/50"
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={300}
        placeholder="e.g. she already has a lot of kitchen stuff"
        className="w-full rounded-full border border-line bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-muted/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15"
      />
      <button
        type="submit"
        disabled={loading || !value.trim()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-burgundy px-5 py-2.5 text-sm font-semibold text-ivory transition hover:bg-[#7a1f2e] disabled:opacity-50"
      >
        {loading ? (
          <>
            <Spinner /> Updating…
          </>
        ) : (
          "Update ideas"
        )}
      </button>
      {error && (
        <p role="alert" className="text-sm text-burgundy">
          {error}
        </p>
      )}
    </form>
  );
}

function CheckLine({ check }: { check: Pick<RecommendResponse, "grounding" | "coverage"> }) {
  const { grounding, coverage } = check;
  if (!grounding.checked) return null;
  return (
    <div role="status" className="space-y-1 rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-line">
      <p className="flex gap-2 text-forest">
        <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest text-[11px] text-ivory">
          ✓
        </span>
        Every reason checked against your own words
      </p>
      {grounding.fixed > 0 && (
        <p className="pl-7 text-xs text-burgundy">
          Removed {grounding.fixed === 1 ? "a detail" : `details in ${grounding.fixed} reasons`} you never mentioned
        </p>
      )}
      {coverage.interests > 0 && (
        <p className="pl-7 text-xs text-muted">
          {coverage.missing.length
            ? `Not covered yet: ${coverage.missing.join(", ")}`
            : `All ${coverage.interests} interest${coverage.interests > 1 ? "s" : ""} covered`}
        </p>
      )}
    </div>
  );
}

function SkeletonList() {
  const steps = ["Reading what you told us", "Picking ideas within budget", "Checking every reason against your words"];
  return (
    <div aria-live="polite" className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
        <Spinner />
        {steps.map((s, i) => (
          <span key={s}>
            {s}
            {i < steps.length - 1 ? " →" : "…"}
          </span>
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex animate-pulse gap-5 rounded-3xl bg-paper p-6 ring-1 ring-line">
          <div className="h-20 w-20 rounded-2xl bg-line" />
          <div className="flex-1 space-y-3">
            <div className="h-3 w-20 rounded bg-line" />
            <div className="h-5 w-1/2 rounded bg-line" />
            <div className="h-3 w-full rounded bg-line/70" />
            <div className="h-3 w-4/5 rounded bg-line/70" />
            <div className="h-9 w-36 rounded-full bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
