import OpenAI from "openai";
import { z } from "zod";

export type GiftNotes = { warm: string; funny: string; short: string };

const Schema = z.object({ warm: z.string(), funny: z.string(), short: z.string() });
const jsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    warm: { type: "string", description: "Heartfelt, 1-2 sentences." },
    funny: { type: "string", description: "Light and playful, 1-2 sentences. Kind, never mean." },
    short: { type: "string", description: "Under 12 words." },
  },
  required: ["warm", "funny", "short"],
};

const SYSTEM = `You write short notes to put inside a gift card, in the shopper's voice, addressed to the recipient.
Use only the facts given about the recipient. Never invent shared memories, names, places, or details.
Don't mention the price or the store. No hashtags. Plain text, no quotation marks around the note.`;

let client: OpenAI | null = null;

export async function writeNotes(input: { recipient: string; gift: string; occasion?: string; facts: string[] }): Promise<GiftNotes> {
  if (!process.env.OPENAI_API_KEY) throw new Error("MISSING_OPENAI_KEY");
  client ??= new OpenAI();
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.8,
    max_completion_tokens: 300,
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: [
          `Recipient: ${input.recipient}`,
          input.occasion ? `Occasion: ${input.occasion}` : "",
          `Gift: ${input.gift}`,
          input.facts.length ? `What the shopper told us about them: ${input.facts.join("; ")}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ],
    response_format: { type: "json_schema", json_schema: { name: "gift_notes", strict: true, schema: jsonSchema } },
  });
  return Schema.parse(JSON.parse(res.choices[0]?.message?.content ?? ""));
}
