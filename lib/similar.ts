import OpenAI from "openai";
import { z } from "zod";
import { cleanIcon } from "./icon";
import { findOffers } from "./offers";

/**
 * Similar products: given one gift idea or product, suggest 4 close alternatives, each from a different angle
 * (cheaper, an upgrade, another brand, a different take on the same need). Product facts only: the model never
 * learns anything about the recipient here, so it can't invent anything about them.
 *
 * Tool use: the model has one tool, `check_store_price`, that searches real U.S. stores. It decides which of its
 * suggestions to check (at most MAX_CHECKS, since each check is one search on a free plan), and a checked item
 * carries the real price, store, and photo. Unchecked items stay labelled as AI estimates.
 */
export const ANGLES = ["cheaper", "upgrade", "other brand", "different take"] as const;
export type Verified = { found: true; price: number; priceText: string; store: string; link: string; thumbnail?: string; title: string } | { found: false };
export type SimilarItem = {
  name: string;
  note: string;
  estPrice: number;
  searchQuery: string;
  angle: (typeof ANGLES)[number];
  icon?: string;
  /** Set when the model checked this item with the store tool. */
  verified?: Verified;
};
export type SimilarResult = { items: SimilarItem[]; checks: { product: string; found: boolean }[] };

const MAX_CHECKS = Math.max(0, Math.min(3, Number(process.env.SIMILAR_TOOL_CHECKS ?? 2)));
const MAX_ROUNDS = MAX_CHECKS + 2;

const Item = z.object({
  name: z.string().min(2).max(120),
  note: z.string().min(2).max(200),
  estPrice: z.number().nonnegative(),
  searchQuery: z.string().min(2).max(120),
  angle: z.enum(ANGLES),
  icon: z.string(),
  checkedProduct: z.string().max(160),
});
const Schema = z.object({ items: z.array(Item) });
const jsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", description: "A specific, buyable product. Brand and model when it helps searching." },
          note: { type: "string", description: "One short sentence: how it compares with the original. Product facts only." },
          estPrice: { type: "number", description: "Typical new price in USD. If you checked it, the real lowest price you found." },
          searchQuery: { type: "string", description: "What to type into Google Shopping to find it." },
          angle: { type: "string", enum: [...ANGLES] },
          icon: { type: "string", description: "ONE emoji that pictures this product." },
          checkedProduct: {
            type: "string",
            description: "The exact `product` text you passed to check_store_price for this item, or an empty string if you did not check it.",
          },
        },
        required: ["name", "note", "estPrice", "searchQuery", "angle", "icon", "checkedProduct"],
      },
    },
  },
  required: ["items"],
};

const TOOL: OpenAI.Chat.Completions.ChatCompletionTool = {
  type: "function",
  function: {
    name: "check_store_price",
    description:
      "Search U.S. stores (Google Shopping) for one specific product. Returns the lowest price for a new listing of that exact product, if one exists, plus how many listings were found. Each call costs one search on a small free plan.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: { product: { type: "string", description: "The specific product to look up: brand and model when known." } },
      required: ["product"],
    },
  },
};

const SYSTEM = `You suggest products similar to one a gift shopper is looking at, for U.S. shoppers.
Return exactly 4 items, one per angle, in this order: cheaper, upgrade, other brand, different take.
- cheaper: does the same job for noticeably less than the original costs.
- upgrade: a better version, still within the price limit.
- other brand: a close equivalent from a different brand.
- different take: a different product that meets the same need.
Rules: never repeat the original product. Every item must be a real kind of product sold new by major U.S. retailers.
Every estPrice must be at or below the price limit. The note compares products only; say nothing about the person receiving it.

You have a tool, check_store_price. Call it at least once and at most ${MAX_CHECKS} times, one product per call. Use it on the
specific, branded suggestions whose price or availability you are least sure of. Never check the original product,
and don't waste checks on generic products.
After a check:
- If it found a new listing, use that real price as estPrice. If the real price breaks a rule (over the limit, or a
  "cheaper" item that isn't cheaper), replace that suggestion with a different one.
- If it found no new listing, replace the suggestion with a product you are more confident is sold in stores.
Put the exact product text you checked in checkedProduct, and leave it empty for items you did not check.`;

let client: OpenAI | null = null;
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export async function findSimilar(input: { name: string; maxPrice: number; refPrice?: number }): Promise<SimilarResult> {
  if (!process.env.OPENAI_API_KEY) throw new Error("MISSING_OPENAI_KEY");
  client ??= new OpenAI();

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: `Original: ${input.name}${input.refPrice ? `\nOriginal costs about: $${input.refPrice}` : ""}\nPrice limit: $${input.maxPrice}`,
    },
  ];
  const results = new Map<string, Verified>();
  const checks: SimilarResult["checks"] = [];
  let content: string | null = null;

  for (let round = 0; round < MAX_ROUNDS && content === null; round++) {
    const canCheck = checks.length < MAX_CHECKS;
    const res = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.5,
      max_completion_tokens: 700,
      messages,
      // First round: at least one real check is required. After that the model decides whether to check another.
      ...(MAX_CHECKS > 0
        ? { tools: [TOOL], tool_choice: !canCheck ? "none" : round === 0 ? "required" : "auto", parallel_tool_calls: false }
        : {}),
      response_format: { type: "json_schema", json_schema: { name: "similar_products", strict: true, schema: jsonSchema } },
    });
    const msg = res.choices[0]?.message;
    if (!msg) break;
    const calls = msg.tool_calls?.filter((c) => c.type === "function") ?? [];
    if (!calls.length) {
      content = msg.content ?? "";
      break;
    }
    messages.push(msg);
    for (const call of calls) {
      messages.push({ role: "tool", tool_call_id: call.id, content: await runCheck(call.function.arguments, input, results, checks) });
    }
  }
  if (content === null) throw new Error("similar: model did not finish");

  const parsed = Schema.parse(JSON.parse(content));
  const original = norm(input.name);
  const ref = input.refPrice;
  return {
    checks,
    items: parsed.items
      .map((i) => {
        const verified = (i.checkedProduct ? results.get(norm(i.checkedProduct)) : undefined) ?? matchCheck(i.name, results);
        const { checkedProduct: _drop, ...rest } = i;
        void _drop;
        // A real price always wins over the model's number.
        return { ...rest, icon: cleanIcon(i.icon), verified, estPrice: verified?.found ? verified.price : i.estPrice };
      })
      .filter((i) => i.estPrice > 0 && i.estPrice <= input.maxPrice && norm(i.name) !== original)
      // "Cheaper" has to be cheaper: at least 5% under what the original costs, when we know that.
      .filter((i) => !(ref && i.angle === "cheaper" && i.estPrice > ref * 0.95))
      .slice(0, 4),
  };
}

const words = (t: string) => new Set(norm(t).split(/[^a-z0-9]+/).filter((w) => w.length > 2));
/** When the model forgot checkedProduct: the check whose product words are mostly in this item's name. */
function matchCheck(name: string, results: Map<string, Verified>): Verified | undefined {
  const n = words(name);
  for (const [product, v] of results) {
    const p = [...words(product)];
    // The brand (first word) must match too: "SterlingPro French Press" must never price a "KONA French Press".
    const brand = norm(product).split(/[^a-z0-9]+/).find(Boolean) ?? "";
    if (p.length && n.has(brand) && p.filter((w) => n.has(w)).length / p.length >= 0.75) return v;
  }
  return undefined;
}

/** Runs one tool call. Returns a short JSON string for the model; records what it found for the final answer. */
async function runCheck(
  rawArgs: string,
  input: { name: string; maxPrice: number },
  results: Map<string, Verified>,
  checks: SimilarResult["checks"],
): Promise<string> {
  const maxPrice = input.maxPrice;
  if (checks.length >= MAX_CHECKS) return JSON.stringify({ error: "No checks left. Answer now without checking more." });
  let product = "";
  try {
    product = String(JSON.parse(rawArgs).product ?? "").slice(0, 120).trim();
  } catch {
    /* fall through */
  }
  if (product.length < 2) return JSON.stringify({ error: "Give a product name." });
  // Asking again for the same product: answer from the first check without spending another search.
  const prior = results.get(norm(product));
  if (prior) return JSON.stringify({ ...(prior.found ? { found: true, lowestNewPrice: prior.price, store: prior.store } : { found: false }), note: "Already checked." });
  // Checking the original wastes a search: say so without spending one, and without using up a check.
  if (norm(product) === norm(input.name)) return JSON.stringify({ error: "That is the original product. Check one of your suggestions instead." });
  try {
    const data = await findOffers(product, maxPrice, product);
    const best = data.offers.find((o) => o.tier === "same" && o.condition === "new");
    const v: Verified = best
      ? { found: true, price: best.price, priceText: best.priceText, store: best.source.split(" - ")[0], link: best.link, thumbnail: best.thumbnail, title: best.title }
      : { found: false };
    results.set(norm(product), v);
    checks.push({ product, found: v.found });
    return JSON.stringify(
      best
        ? { found: true, lowestNewPrice: best.price, store: v.found ? v.store : "", listingTitle: best.title.slice(0, 100), storesWithListings: data.offers.length }
        : { found: false, listingsWithinLimit: data.offers.length, note: "No new listing of this exact product within the price limit." },
    );
  } catch (e) {
    // Store search down or out of quota: tell the model, and don't count it as a finding.
    checks.push({ product, found: false });
    return JSON.stringify({ error: e instanceof Error && e.message.includes("SERPAPI") ? "Store search is not configured." : "Store search failed. Continue without it." });
  }
}
