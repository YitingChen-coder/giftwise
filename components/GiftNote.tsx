"use client";

import { useState } from "react";
import { Spinner } from "./Offers";
import Icon from "./Icon";

type Notes = { warm: string; funny: string; short: string };
const TONES: { key: keyof Notes; label: string }[] = [
  { key: "warm", label: "Warm" },
  { key: "funny", label: "Funny" },
  { key: "short", label: "Short" },
];

/**
 * One tap writes a card message in three tones, from the same facts the ideas use.
 * A hook returning the button and the panel, so a card can put them in different places.
 */
export function useGiftNote({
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
  const [open, setOpen] = useState(false);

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
      setOpen(true);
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

  const button = (
    <button
      type="button"
      onClick={() => (notes ? setOpen((o) => !o) : write())}
      disabled={state === "loading"}
      aria-expanded={notes ? open : undefined}
      className={`btn btn-ghost ${open ? "bg-burgundy/8 text-burgundy" : "text-burgundy hover:bg-burgundy/5"}`}
    >
      {state === "loading" ? (
        <>
          <Spinner /> Writing…
        </>
      ) : state === "error" ? (
        "Couldn't write it. Try again"
      ) : (
        <>
          <Icon name="pen" /> Card note
        </>
      )}
    </button>
  );
  if (!notes || !open) return { button, panel: null };

  const panel = (
    <div className="rounded-2xl bg-ivory/70 p-4 ring-1 ring-gold/50 animate-[rise_.2s_ease-out]">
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
  return { button, panel };
}
