import OpenAI from "openai";
import { z } from "zod";
import { cleanIcon } from "./icon";

/**
 * Similar products: given one gift idea or product, suggest 4 close alternatives, each from a different angle
 * (cheaper, an upgrade, another brand, a different take on the same need). Product facts only: the model never
 * learns anything about the recipient here, so it can't invent anything about them.
 */
export const ANGLES = ["cheaper", "upgrade", "other brand", "different take"] as const;
export type SimilarItem = { name: string; note: string; estPrice: number; searchQuery: string; angle: (typeof ANGLES)[number]; icon?: string };

const Item = z.object({
  name: z.string().min(2).max(120),
  note: z.string().min(2).max(200),
  estPrice: z.number().nonnegative(),
  searchQuery: z.string().min(2).max(120),
  angle: z.enum(ANGLES),
  icon: z.string(),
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
          estPrice: { type: "number", description: "Typical new price in USD." },
          searchQuery: { type: "string", description: "What to type into Google Shopping to find it." },
          angle: { type: "string", enum: [...ANGLES] },
          icon: { type: "string", description: "ONE emoji that pictures this product." },
        },
        required: ["name", "note", "estPrice", "searchQuery", "angle", "icon"],
      },
    },
  },
  required: ["items"],
};

const SYSTEM = `You suggest products similar to one a gift shopper is looking at, for U.S. shoppers.
Return exactly 4 items, one per angle, in this order: cheaper, upgrade, other brand, different take.
- cheaper: does the same job for noticeably less than the original costs.
- upgrade: a better version, still within the price limit.
- other brand: a close equivalent from a different brand.
- different take: a different product that meets the same need.
Rules: never repeat the original product. Every item must be a real kind of product sold new by major U.S. retailers.
Every estPrice must be at or below the price limit. The note compares products only; say nothing about the person receiving it.`;

let client: OpenAI | null = null;

export async function findSimilar(input: { name: string; maxPrice: number; refPrice?: number }): Promise<SimilarItem[]> {
  if (!process.env.OPENAI_API_KEY) throw new Error("MISSING_OPENAI_KEY");
  client ??= new OpenAI();
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.6,
    max_completion_tokens: 500,
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Original: ${input.name}${input.refPrice ? `\nOriginal costs about: $${input.refPrice}` : ""}\nPrice limit: $${input.maxPrice}`,
      },
    ],
    response_format: { type: "json_schema", json_schema: { name: "similar_products", strict: true, schema: jsonSchema } },
  });
  const parsed = Schema.parse(JSON.parse(res.choices[0]?.message?.content ?? ""));
  const original = input.name.trim().toLowerCase();
  const ref = input.refPrice;
  return (
    parsed.items
      .filter((i) => i.estPrice > 0 && i.estPrice <= input.maxPrice && i.name.trim().toLowerCase() !== original)
      // "Cheaper" has to be cheaper: at least 5% under what the original costs, when we know that.
      .filter((i) => !(ref && i.angle === "cheaper" && i.estPrice > ref * 0.95))
      .slice(0, 4)
      .map((i) => ({ ...i, icon: cleanIcon(i.icon) }))
  );
}
