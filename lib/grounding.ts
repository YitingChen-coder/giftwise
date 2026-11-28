import type OpenAI from "openai";
import { z } from "zod";
import type { GiftIdea } from "./types";

/**
 * Grounding check: a second, cheap model pass reads only the shopper's own words and each
 * reason, finds claims about the recipient that the shopper never made (e.g. "not straining
 * her knees" when knees were never mentioned), and rewrites those reasons without them.
 * It also returns the exact phrases each reason relies on; the server keeps only phrases
 * that really appear in the shopper's words, so the "Based on" line can't be invented either.
 */

const CheckSchema = z.object({
  checks: z.array(
    z.object({
      index: z.number().int(),
      unsupported: z.array(z.string()),
      rewrite: z.string(),
      evidence: z.array(z.string()),
    }),
  ),
});

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    checks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          index: { type: "integer", description: "Index of the reason being checked, starting at 0." },
          unsupported: {
            type: "array",
            items: { type: "string" },
            description: "Short quotes of claims about the recipient that the shopper's words do not support. Empty if none.",
          },
          rewrite: {
            type: "string",
            description: "The reason with every unsupported claim removed, 1-2 sentences. If nothing is unsupported, repeat the reason unchanged.",
          },
          evidence: {
            type: "array",
            items: { type: "string" },
            description: "1-3 phrases copied EXACTLY, word for word, from the shopper's words that support this reason.",
          },
        },
        required: ["index", "unsupported", "rewrite", "evidence"],
      },
    },
  },
  required: ["checks"],
} as const;

const SYSTEM = `You fact-check gift recommendation reasons. The shopper's words are the ONLY source of truth about the recipient.
A claim is UNSUPPORTED if it states or implies something about the recipient that the shopper did not say: health or body, age, habits, routines, how often they do something, where they do it, possessions, skills, feelings, life events, relationships, or preferences.
Words that add a habit, frequency, or place are unsupported unless the shopper said them: "daily", "every morning", "on the go", "at work", "at home", "favorite", "always", "after retiring".
SUPPORTED (never flag): anything the shopper said, including health details they gave (if they said "has bad knees", mentioning her knees is fine); benefits of the product itself ("keeps hands warm", "more comfortable while gardening"); and reasonable links to what they said ("since she reads mysteries, a new mystery fits").
Check every clause on its own.
Example. Shopper: "He likes coffee." Reason: "A travel mug for his daily coffee on the go, so he can enjoy his favorite drink at work." Unsupported: "daily", "on the go", "his favorite drink", "at work". Rewrite: "He likes coffee, so a good travel mug is something he can use with it."
Example. Shopper: "She likes mystery novels and is always cold." Reason: "She's always cold and reads by the fireplace every night after retiring." Unsupported: "reads by the fireplace every night", "after retiring". Rewrite: "She's always cold, so this keeps her warm while she reads her mystery novels."
For each reason: list unsupported claims, give a rewrite without them (keep the warm tone, 1-2 sentences), and copy 1-3 supporting phrases exactly from the shopper's words.`;

const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/[“”"'‘’.,!?;:()]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const STOP = new Set(["she", "he", "they", "her", "his", "their", "likes", "like", "loves", "love", "and", "the", "for", "with", "into", "is", "are", "really", "very", "also", "a", "an", "of", "to", "gift"]);
const stem = (w: string) => (w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y" : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const content = (t: string) =>
  norm(t)
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem);

/** Short verbatim pieces of the source: split at punctuation, line breaks and " and ". */
function clauses(source: string): string[] {
  return source
    .split(/[\n.,;!?]+|\s+and\s+|\s+but\s+/i)
    .map((c) => c.replace(/^(gift for|occasion|also|change request):\s*/i, "").trim())
    .filter((c) => content(c).length > 0);
}

/**
 * Keep only phrases the shopper really said. A phrase that appears word for word is kept as is.
 * A paraphrase ("likes mystery novels") is replaced by the shopper's own clause it comes from
 * ("mystery novels") when most of its key words are in that clause; otherwise it is dropped.
 */
export function realQuotes(phrases: string[], source: string): string[] {
  const src = norm(source);
  const parts = clauses(source);
  const out: string[] = [];
  const add = (q: string) => {
    if (!out.some((o) => norm(o) === norm(q))) out.push(q);
  };
  for (const p of phrases) {
    const n = norm(p);
    if (n.length >= 3 && src.includes(n)) {
      add(p.trim().replace(/^["“]|["”]$/g, "").replace(/[.]$/, ""));
      continue;
    }
    const words = content(p);
    if (!words.length) continue;
    let best = "";
    let score = 0;
    for (const c of parts) {
      const cw = new Set(content(c));
      const hit = words.filter((w) => cw.has(w)).length / words.length;
      if (hit > score) [best, score] = [c, hit];
    }
    if (score >= 0.6) add(best);
  }
  return out.slice(0, 3);
}

export async function groundReasons(
  client: OpenAI,
  shopperWords: string,
  ideas: GiftIdea[],
): Promise<{ ideas: GiftIdea[]; fixed: number }> {
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_GROUNDING_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0,
    max_completion_tokens: 800,
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Shopper's words:\n"""${shopperWords}"""\n\nReasons to check:\n${ideas.map((i, n) => `${n}. [${i.name}] ${i.why}`).join("\n")}`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "grounding_check", strict: true, schema: jsonSchema as unknown as Record<string, unknown> },
    },
  });
  const parsed = CheckSchema.parse(JSON.parse(res.choices[0]?.message?.content ?? ""));

  let fixed = 0;
  const out = ideas.map((idea, n) => {
    const c = parsed.checks.find((x) => x.index === n);
    if (!c) return idea;
    const evidence = realQuotes([...c.evidence, ...(idea.evidence ?? [])], shopperWords);
    // Guard against false alarms: a flagged claim whose key words are mostly in the shopper's own
    // words (e.g. "her bad knees" when they wrote "has bad knees") is supported, so it is ignored.
    const unsupported = c.unsupported.map((u) => u.trim()).filter((u) => u && !mostlySaid(u, shopperWords));
    if (unsupported.length && c.rewrite.trim()) {
      fixed += 1;
      return { ...idea, why: c.rewrite.trim(), evidence, removedClaims: unsupported.slice(0, 3) };
    }
    return { ...idea, evidence };
  });
  return { ideas: out, fixed };
}

/** True when at least half of a claim's key words appear in the shopper's words. */
const HABIT = /\b(daily|every|each|always|usually|often|night|nights|morning|mornings|weekend|weekends|on the go|commute|at work|at home|favorite|favourite|routine|retir\w*)\b/i;

export function mostlySaid(claim: string, source: string): boolean {
  // A habit, frequency, or place word they never used makes the claim new information.
  const habit = claim.match(HABIT);
  if (habit && !norm(source).includes(habit[0].toLowerCase())) return false;
  const words = content(claim);
  if (!words.length) return true;
  const src = new Set(content(source));
  return words.filter((w) => src.has(w)).length / words.length >= 0.5;
}
