"use client";

import { useState } from "react";
import { Spinner } from "./Offers";

type Notes = { warm: string; funny: string; short: string };
const TONES: { key: keyof Notes; label: string }[] = [
  { key: "warm", label: "Warm" },
  { key: "funny", label: "Funny" },
  { key: "short", label: "Short" },
];

/** One tap writes a card message in three tones, from the same facts the ideas use. */
export default function GiftNote({
  recipient,
  gift,
  occasion,
  facts,
  onKeep,
}: {
  recipient: string;
  gift: string;
  occasion?: string;
  facts: string[];
  onKeep?: (note: string) => void;
}) {
  const [state, setState] = useState<"idle" | "loading" | "error" | "done">("idle");
  const [notes, setNotes] = useState<Notes | null>(null);
  const [tone, setTone] = useState<keyof Notes>("warm");
  const [copied, setCopied] = useState(false);
  const [kept, setKept] = useState(false);

  async function write() {
    setState("loading");
    try {
      const res = await fetch("/api/note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient, gift, occasion, facts }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNotes(data);
      setState("done");
    } catch {
      setState("error");
    }
  }

  async function copy() {
    if (!notes) return;
    try {
      await navigator.clipboard.writeText(notes[tone]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }

  if (state !== "done" || !notes) {
    return (
      <button
        type="button"
        onClick={write}
        disabled={state === "loading"}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-burgundy transition hover:bg-burgundy/5 disabled:opacity-60"
      >
        {state === "loading" ? (
          <>
            <Spinner /> Writing…
          </>
        ) : state === "error" ? (
          "Couldn't write a note. Try again"
        ) : (
          <>
            <span aria-hidden>✎</span> Write a card note
          </>
        )}
      </button>
    );
  }

  return (
    <div className="mt-1 w-full rounded-2xl bg-white p-4 ring-1 ring-gold/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-burgundy">For the card</p>
        <div role="tablist" aria-label="Note tone" className="flex gap-1">
          {TONES.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={tone === t.key}
              onClick={() => setTone(t.key)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone === t.key ? "bg-forest text-ivory" : "text-muted hover:bg-ivory"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 font-display text-lg italic leading-snug text-charcoal">{notes[tone]}</p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        <button type="button" onClick={copy} className="font-semibold text-forest hover:underline">
          {copied ? "Copied ✓" : "Copy"}
        </button>
        {onKeep && (
          <button
            type="button"
            onClick={() => {
              onKeep(notes[tone]);
              setKept(true);
              setTimeout(() => setKept(false), 1800);
            }}
            className="font-semibold text-burgundy hover:underline"
          >
            {kept ? "Saved to gift list ✓" : "♡ Save with this gift"}
          </button>
        )}
        <button type="button" onClick={write} className="text-muted hover:text-forest hover:underline">
          Rewrite
        </button>
      </div>
    </div>
  );
}
