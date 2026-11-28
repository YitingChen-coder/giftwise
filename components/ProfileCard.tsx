"use client";

import { useState } from "react";
import type { GiftIdea, Profile } from "@/lib/types";

const KIND_ICON = { interest: "♥", constraint: "⚠", trait: "•" } as const;
const KIND_LABEL = { interest: "Interest", constraint: "Keep in mind", trait: "About them" } as const;
const key = (t: string) => t.trim().toLowerCase();

/**
 * "What we heard": the AI's reading of the shopper's description as editable tags.
 * Tap ★ to require a tag, × to drop it, or add one. Changes apply on "Update ideas".
 */
export default function ProfileCard({
  profile,
  ideas,
  dirty,
  loading,
  onChange,
  onApply,
}: {
  profile: Profile;
  ideas: GiftIdea[];
  dirty: boolean;
  loading: boolean;
  onChange: (p: Profile) => void;
  onApply: () => void;
}) {
  const [draft, setDraft] = useState("");
  const usedBy = (label: string) => ideas.filter((i) => i.covers?.some((c) => key(c) === key(label))).length;

  const toggleStar = (label: string) =>
    onChange({ ...profile, facts: profile.facts.map((f) => (f.label === label ? { ...f, starred: !f.starred } : f)) });
  const remove = (label: string) =>
    onChange({ facts: profile.facts.filter((f) => f.label !== label), removed: [...profile.removed, label] });
  const restore = (label: string) =>
    onChange({
      facts: [...profile.facts, { label, kind: "interest", quote: label }],
      removed: profile.removed.filter((r) => r !== label),
    });
  const add = () => {
    const label = draft.trim().slice(0, 40);
    if (!label || profile.facts.some((f) => key(f.label) === key(label)) || profile.facts.length >= 10) return;
    onChange({
      facts: [...profile.facts, { label, kind: "interest", quote: label, starred: true }],
      removed: profile.removed.filter((r) => key(r) !== key(label)),
    });
    setDraft("");
  };

  return (
    <section aria-labelledby="heard" className="rounded-2xl bg-paper p-5 ring-1 ring-line sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="heard" className="font-display text-xl text-forest">
          What we heard
        </h3>
        <p className="text-xs text-muted">Every idea is built only from these. ★ = must include · × = leave out</p>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {profile.facts.map((f) => {
          const n = usedBy(f.label);
          return (
            <li
              key={f.label}
              className={`inline-flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-sm ring-1 ${
                f.starred ? "bg-gold/20 ring-gold" : "bg-white ring-line"
              }`}
              title={`${KIND_LABEL[f.kind]}${key(f.quote) !== key(f.label) ? ` · you said “${f.quote}”` : ""}`}
            >
              <span aria-hidden className={f.kind === "constraint" ? "text-burgundy" : "text-forest"}>
                {KIND_ICON[f.kind]}
              </span>
              <span className="font-medium text-charcoal">{f.label}</span>
              {!dirty && f.kind !== "constraint" && (
                <span className={`ml-1 text-[11px] ${n ? "text-forest" : "text-muted"}`}>{n ? `✓ ${n} idea${n > 1 ? "s" : ""}` : "not used"}</span>
              )}
              <button
                type="button"
                onClick={() => toggleStar(f.label)}
                aria-pressed={!!f.starred}
                aria-label={`${f.starred ? "Unstar" : "Star"} ${f.label}`}
                className={`ml-1 grid h-7 w-7 place-items-center rounded-full transition hover:bg-gold/30 ${f.starred ? "text-gold" : "text-muted/60"}`}
              >
                ★
              </button>
              <button
                type="button"
                onClick={() => remove(f.label)}
                aria-label={`Leave out ${f.label}`}
                className="grid h-7 w-7 place-items-center rounded-full text-muted transition hover:bg-burgundy/10 hover:text-burgundy"
              >
                ×
              </button>
            </li>
          );
        })}
        {profile.removed.map((r) => (
          <li key={`rm-${r}`}>
            <button
              type="button"
              onClick={() => restore(r)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm border border-dashed border-line text-muted hover:text-forest"
              aria-label={`Bring back ${r}`}
            >
              <span className="line-through">{r}</span> <span aria-hidden>↺</span>
            </button>
          </li>
        ))}
        <li>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
            className="inline-flex items-center rounded-full bg-white pl-3 ring-1 ring-line focus-within:ring-forest"
          >
            <label htmlFor="add-tag" className="sr-only">
              Add something they like
            </label>
            <input
              id="add-tag"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={40}
              placeholder="+ add (e.g. jazz)"
              className="w-32 bg-transparent py-1.5 text-sm text-charcoal placeholder:text-muted/60 focus:outline-none"
            />
            {draft.trim() && (
              <button type="submit" className="mr-1 rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-ivory">
                Add
              </button>
            )}
          </form>
        </li>
      </ul>

      {dirty && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onApply}
            disabled={loading || !profile.facts.length}
            className="inline-flex items-center gap-2 rounded-full bg-burgundy px-5 py-2.5 text-sm font-semibold text-ivory shadow-sm transition hover:bg-[#7a1f2e] disabled:opacity-60"
          >
            {loading ? "Updating…" : "Update ideas with these tags"}
          </button>
          <span className="text-xs text-muted">Your current ideas stay until you update.</span>
        </div>
      )}
    </section>
  );
}
