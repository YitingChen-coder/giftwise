import OpenAI from "openai";
import { z } from "zod";

/**
 * Offer relevance: one cheap model call labels each store listing against the gift idea.
 *   same        = this listing IS the thing (generic idea: exactly that kind of product;
 *                 specific product: same model and generation)
 *   line        = same brand/line, but another generation, size, color set, or bundle
 *   alternative = a different product that could replace it (shown apart, never in the price comparison)
 *   irrelevant  = accessory, part, unrelated item, or merely themed merchandise (hidden)
 */
export type Tier = "same" | "line" | "alternative" | "irrelevant";

const Schema = z.object({ labels: z.array(z.object({ index: z.number().int(), tier: z.enum(["same", "line", "alternative", "irrelevant"]) })) });
const jsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    labels: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          index: { type: "integer" },
          tier: { type: "string", enum: ["same", "line", "alternative", "irrelevant"] },
        },
        required: ["index", "tier"],
      },
    },
  },
  required: ["labels"],
};

const SYSTEM = `You match store listings to what a gift shopper is looking for.
Label every listing with one tier:
- same: the listing is exactly what was asked for. For a generic idea ("gardening tool set"), any product of exactly that kind counts. For a specific product ("AirPods Pro 2"), only the same brand, model, and generation. If no generation, size, or capacity was named ("Kindle Paperwhite"), any current standard version of that model counts as same; kids, special, or older editions are line.
- line: SAME BRAND and product line as a specific product, but a different generation, size, capacity, or bundle (e.g. "AirPods 4" when "AirPods Pro 2" was asked). Never use line for another brand.
- alternative: the same category from another brand or a close substitute (e.g. Bose or Sony earbuds when "AirPods Pro 2" was asked; a garden kneeler set when "gardening tool set" was asked).
- irrelevant: only for accessories or parts (case, cover, refill, replacement tips), a single piece when a set was asked for, unrelated merchandise that just shares a theme or character, or a product from a different category.
Judge from the listing title only. When unsure between same and alternative, choose alternative.`;

let client: OpenAI | null = null;

export async function labelOffers(target: string, titles: string[]): Promise<Tier[] | null> {
  if (!titles.length) return null;
  if (!process.env.OPENAI_API_KEY) {
    console.error("labelOffers: no OpenAI key");
    return null;
  }
  client ??= new OpenAI();
  try {
    const res = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0,
      max_completion_tokens: 1400,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Looking for: ${target}\n\nListings:\n${titles.map((t, i) => `${i}. ${t.slice(0, 160)}`).join("\n")}` },
      ],
      response_format: { type: "json_schema", json_schema: { name: "offer_labels", strict: true, schema: jsonSchema } },
    });
    const parsed = Schema.parse(JSON.parse(res.choices[0]?.message?.content ?? ""));
    const out: Tier[] = titles.map(() => "alternative");
    let seen = 0;
    for (const l of parsed.labels) {
      if (l.index < 0 || l.index >= titles.length) continue;
      // Guard: "the same thing" and "another version" must share a brand, model, or product word with what was asked
      // for. Catches e.g. an RTIC tumbler labelled the same product as a "Stanley Quencher 40 oz".
      const strict = l.tier === "same" || l.tier === "line";
      out[l.index] = strict && !sharesNameWord(target, titles[l.index]) ? "alternative" : l.tier;
      seen++;
    }
    if (seen < Math.ceil(titles.length / 2)) {
      console.error(`labelOffers: model labelled only ${seen} of ${titles.length} listings`);
      return null;
    }
    return out;
  } catch (e) {
    console.error("labelOffers failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

const GENERIC = new Set(["with", "for", "and", "the", "set", "kit", "pack", "gift", "search", "wireless", "new"]);
const nameWords = (t: string) =>
  t
    .toLowerCase()
    .replace(/\(search:.*\)/, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !GENERIC.has(w));

/** Word match that tolerates endings: "garden" ~ "gardening", "blanket" ~ "blankets". */
const close = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

export function sharesNameWord(target: string, title: string): boolean {
  const t = nameWords(title);
  return nameWords(target).some((w) => t.some((x) => close(w, x)));
}
