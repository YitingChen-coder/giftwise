"use client";

import { useState } from "react";
import type { Inspection } from "@/lib/inspect";
import { Spinner } from "./Offers";

type State = { status: "idle" } | { status: "loading" } | { status: "error"; message: string } | { status: "done"; data: Inspection };

const MATCH = {
  yes: { label: "Looks like a match", cls: "bg-forest/10 text-forest", icon: "✓" },
  partly: { label: "Partly a match", cls: "bg-gold/25 text-charcoal", icon: "≈" },
  no: { label: "Probably not what you want", cls: "bg-burgundy/10 text-burgundy", icon: "!" },
} as const;

/** "AI photo check": a hook returning the button and the result panel, so callers can place them separately. */
export function usePhotoCheck({ image, title, idea }: { image?: string; title: string; idea: string }) {
  const [state, setState] = useState<State>({ status: "idle" });

  async function run() {
    if (!image) return;
    if (state.status === "done") return setState({ status: "idle" });
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, title: title.slice(0, 200), idea: idea.slice(0, 160) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't check this photo.");
      setState({ status: "done", data });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't check this photo." });
    }
  }

  const button = image ? (
    <button
      type="button"
      onClick={run}
      disabled={state.status === "loading"}
      aria-expanded={state.status === "done"}
      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-forest ring-1 ring-forest/30 transition hover:bg-forest/5 disabled:opacity-60"
    >
      {state.status === "loading" ? (
        <>
          <Spinner /> Checking photo…
        </>
      ) : state.status === "done" ? (
        "Hide photo check"
      ) : (
        <>
          <span aria-hidden>🔍</span> AI photo check
        </>
      )}
    </button>
  ) : null;

  const panel =
    state.status === "done" ? (
      <PhotoResult image={image!} data={state.data} />
    ) : state.status === "error" ? (
      <p role="alert" className="rounded-xl bg-burgundy/5 px-3 py-2 text-xs text-burgundy">
        {state.message}
      </p>
    ) : null;

  return { button, panel };
}

function PhotoResult({ image, data }: { image: string; data: Inspection }) {
  const m = MATCH[data.match];
  return (
    <div className="flex gap-3 rounded-xl bg-white p-3 ring-1 ring-forest/20 animate-[rise_.25s_ease-out]" aria-live="polite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" className="h-24 w-24 shrink-0 rounded-lg bg-white object-contain ring-1 ring-line" />
      <div className="min-w-0 space-y-1.5 text-xs leading-relaxed text-charcoal">
        <p className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${m.cls}`}>
          <span aria-hidden>{m.icon}</span> {m.label}
        </p>
        <p>
          <span className="font-semibold">In the photo:</span> {data.what} {data.matchWhy}
        </p>
        {data.checks.length > 0 && (
          <div>
            <p className="font-semibold">Check before you buy:</p>
            <ul className="ml-4 list-disc text-muted">
              {data.checks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        {data.giftTip && (
          <p className="text-muted">
            <span aria-hidden>🎁 </span>
            {data.giftTip}
          </p>
        )}
        <p className="text-[10px] text-muted">AI read only the photo and title. Confirm details on the store page.</p>
      </div>
    </div>
  );
}
