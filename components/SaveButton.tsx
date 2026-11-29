"use client";

import { useEffect, useRef, useState } from "react";
import { personLabel } from "./categories";
import Icon from "./Icon";
import { useGiftList, type NewItem } from "@/lib/giftList";

/**
 * ♡ Save to the gift list. When we already know who it's for (the gift finder), one tap saves.
 * When we don't ("I know what I want"), a small popover asks who it's for first.
 */
export default function SaveButton({
  item,
  budget,
  size = "md",
}: {
  item: Omit<NewItem, "person"> & { person?: string };
  budget?: number;
  size?: "md" | "lg";
}) {
  const list = useGiftList();
  const [asking, setAsking] = useState(false);
  const [who, setWho] = useState("");
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const person = item.person ?? savedFor ?? undefined;
  const saved = person ? list.find(person, item.name) : undefined;

  useEffect(() => {
    if (!asking) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !boxRef.current?.contains(e.target as Node)) setAsking(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [asking]);

  function save(p: string) {
    const name = p.trim().slice(0, 80);
    if (!name) return;
    list.upsert({ ...item, person: name }, budget);
    setSavedFor(name);
    setAsking(false);
    setWho("");
  }

  function onClick() {
    if (saved) return list.remove(saved.id);
    if (item.person) return save(item.person);
    setAsking((a) => !a);
  }

  const big = size === "lg";
  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={!!saved}
        aria-label={saved ? `Remove ${item.name} from your gift list` : `Save ${item.name} to your gift list`}
        title={saved ? "Saved. Tap to remove" : "Save to gift list"}
        className={
          big
            ? `btn px-4 py-2.5 ${saved ? "bg-burgundy text-ivory hover:bg-[#7a1f2e]" : "bg-white text-burgundy ring-1 ring-burgundy/25 hover:bg-burgundy/5"}`
            : `grid h-10 w-10 place-items-center rounded-full transition ${
                saved ? "bg-burgundy text-ivory shadow-sm hover:bg-[#7a1f2e]" : "bg-white text-burgundy ring-1 ring-line hover:ring-burgundy/40 hover:bg-burgundy/5"
              }`
        }
      >
        <Icon name="heart" filled={!!saved} className={`h-[18px] w-[18px] ${saved ? "animate-[pop_.3s_ease-out]" : ""}`} />
        {big && (saved ? "Saved" : "Save")}
      </button>
      {asking && (
        <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl bg-white p-4 text-left shadow-xl ring-1 ring-line">
          <p className="text-sm font-semibold text-charcoal">Who is it for?</p>
          {list.people.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {list.people.map((p) => (
                <button key={p} type="button" onClick={() => save(p)} className="rounded-full bg-ivory px-3 py-1 text-sm text-forest ring-1 ring-line hover:ring-forest">
                  {personLabel(p)}
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(who);
            }}
            className="mt-2 flex gap-1.5"
          >
            <label htmlFor="save-who" className="sr-only">
              Name or relationship
            </label>
            <input
              id="save-who"
              autoFocus
              value={who}
              onChange={(e) => setWho(e.target.value)}
              maxLength={80}
              placeholder="e.g. Mom"
              className="min-w-0 flex-1 rounded-full border border-line px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
            />
            <button type="submit" disabled={!who.trim()} className="rounded-full bg-forest px-3 py-1.5 text-sm font-semibold text-ivory disabled:opacity-50">
              Save
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
