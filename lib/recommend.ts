import OpenAI from "openai";
import { z } from "zod";
import { groundReasons, realQuotes } from "./grounding";
import { cleanIcon } from "./icon";
import { CATEGORIES, type GiftIdea, type Preferences, type Profile, type ProfileFact, type RecommendResponse } from "./types";

const IdeaSchema = z.object({
  name: z.string(),
  why: z.string(),
  estPrice: z.number(),
  searchQuery: z.string(),
  category: z.enum(CATEGORIES),
  covers: z.array(z.string()),
  icon: z.string(),
});
const FactSchema = z.object({ label: z.string(), kind: z.enum(["interest", "constraint", "trait"]), quote: z.string() });
const ResultSchema = z.object({ facts: z.array(FactSchema).optional(), ideas: z.array(IdeaSchema) });

const ideaJson = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", description: "Short, specific gift name (a product type, not a brand ad)." },
    why: { type: "string", description: "One or two sentences tying the gift to what the shopper said. No new facts about the recipient." },
    estPrice: { type: "number", description: "Typical U.S. retail price in USD. Must be at or below the budget." },
    searchQuery: { type: "string", description: "A 3-7 word Google Shopping query that finds this exact kind of product." },
    category: { type: "string", enum: [...CATEGORIES], description: "What kind of gift this is." },
    covers: { type: "array", items: { type: "string" }, description: "Exact labels of the profile facts this idea uses." },
    icon: { type: "string", description: "ONE emoji that pictures this exact product (a book -> 📖, a plant kit -> 🪴, a teapot -> 🫖, a blanket -> 🛋️). Not a generic gift or palette emoji." },
  },
  required: ["name", "why", "estPrice", "searchQuery", "category", "covers", "icon"],
};
const factJson = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", description: "1-4 word tag, e.g. 'gardening', 'always cold', 'small apartment'." },
    kind: { type: "string", enum: ["interest", "constraint", "trait"], description: "interest: something they like or do. constraint: something to avoid or a limit. trait: other fact about them." },
    quote: { type: "string", description: "The shopper's exact words this fact comes from, copied word for word." },
  },
  required: ["label", "kind", "quote"],
};
function schemaFor(extractProfile: boolean) {
  const properties: Record<string, unknown> = { ideas: { type: "array", items: ideaJson } };
  if (extractProfile) properties.facts = { type: "array", items: factJson, description: "Facts the shopper actually stated about the recipient. 1-6 items." };
  return { type: "object", additionalProperties: false, properties, required: Object.keys(properties) };
}

const SYSTEM = `You are GiftWise, a thoughtful holiday gift advisor for U.S. shoppers.
Rules:
- Suggest exactly 5 distinct gift ideas. Mix categories: use at least 3 different categories across the 5.
- No two ideas may be the same type of product (not two blankets, two mugs, or two books in different styles). Each idea is a different kind of item.
- Every estPrice MUST be at or below the budget. Prefer ideas that are realistically purchasable new from major U.S. retailers at that price.
- Use only what the shopper said. Never invent facts about the recipient (health, body, age, habits, what they own).
- Across the 5 ideas, use EVERY interest in the profile at least once, unless the shopper removed it.
- "covers" lists the exact profile labels each idea uses.
- Never state a real store price; estPrice is only a rough estimate. Real prices are looked up separately.
- searchQuery should be generic enough to return several retailers, but specific enough to match the idea.
- If the shopper gives a refinement, follow it and replace ideas they did not like, while still covering every interest.`;

let client: OpenAI | null = null;
function getClient() {
  if (!process.env.OPENAI_API_KEY) throw new Error("MISSING_OPENAI_KEY");
  client ??= new OpenAI();
  return client;
}

const key = (t: string) => t.trim().toLowerCase();

function profileLines(p: Profile): string {
  const facts = p.facts.map((f) => `- [${f.kind}${f.starred ? ", MUST USE" : ""}] ${f.label}`);
  const lines = [`Profile (the only facts you may use):`, ...facts];
  if (p.removed.length) lines.push(`Removed by the shopper (do NOT use these): ${p.removed.join(", ")}`);
  return lines.join("\n");
}

/** Everything the shopper actually typed or chose: the only source of truth for grounding. */
function shopperWords(prefs: Preferences, profile: Profile | undefined, refinement: string) {
  const added = profile?.facts.filter((f) => key(f.quote) === key(f.label)).map((f) => f.label) ?? [];
  return [
    `Gift for: ${prefs.recipient}`,
    prefs.occasion ? `Occasion: ${prefs.occasion}` : "",
    prefs.interests,
    added.length ? `Also: ${added.join(", ")}` : "",
    refinement ? `Change request: ${refinement}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function recommendGifts(
  prefs: Preferences,
  previous: GiftIdea[] = [],
  refinement = "",
  givenProfile?: Profile,
  more = false,
): Promise<RecommendResponse> {
  const openai = getClient();
  const extract = !givenProfile;
  const words = shopperWords(prefs, givenProfile, refinement);

  const lines = [
    `Recipient: ${prefs.recipient}`,
    `Budget: up to $${prefs.budget} USD`,
    prefs.occasion ? `Occasion: ${prefs.occasion}` : "",
    `What the shopper told us: ${prefs.interests}`,
    givenProfile ? profileLines(givenProfile) : "First list the facts the shopper stated, then use their labels in covers.",
  ].filter(Boolean);

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: lines.join("\n") },
  ];
  if (previous.length && more) {
    messages.push({ role: "assistant", content: JSON.stringify({ ideas: previous.map(({ name, why, estPrice, searchQuery }) => ({ name, why, estPrice, searchQuery })) }) });
    messages.push({
      role: "user",
      content: "Show 5 MORE gift ideas, all different from every idea above: no repeats and no close variants. Explore other categories too. Keep covering the profile.",
    });
  } else if (previous.length && refinement) {
    messages.push({ role: "assistant", content: JSON.stringify({ ideas: previous.map(({ name, why, estPrice, searchQuery }) => ({ name, why, estPrice, searchQuery })) }) });
    messages.push({ role: "user", content: `Refinement: ${refinement}\nKeep covering every interest in the profile.` });
  }

  const ask = async (msgs: typeof messages, withProfile: boolean) => {
    const res = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.7,
      max_completion_tokens: 1400,
      messages: msgs,
      response_format: {
        type: "json_schema",
        json_schema: { name: "gift_ideas", strict: true, schema: schemaFor(withProfile) },
      },
    });
    const content = res.choices[0]?.message?.content ?? "";
    return { content, parsed: ResultSchema.parse(JSON.parse(content)) };
  };

  const first = await ask(messages, extract);

  // The profile: the shopper's edited tags, or facts extracted now. An extracted fact is kept
  // only if its quote really appears in what the shopper typed, so tags can't be invented.
  const profile: Profile = givenProfile ?? {
    facts: dedupe(
      (first.parsed.facts ?? [])
        .map((f) => ({ ...f, label: f.label.trim().slice(0, 40), quote: realQuotes([f.quote, f.label], prefs.interests)[0] ?? "" }))
        .filter((f) => f.label && f.quote),
    ).slice(0, 8),
    removed: [],
  };

  // Coverage check: every interest the shopper kept must appear in at least one idea. Retry once if not.
  const interests = profile.facts.filter((f) => f.kind === "interest" || f.starred).map((f) => f.label);
  let ideas = cleanIdeas(first.parsed.ideas, profile);
  let missing = uncovered(interests, ideas);
  let dupes = sameTypeDupes(ideas);
  let retried = false;
  if ((missing.length && interests.length <= 6) || dupes.length) {
    retried = true;
    const problems = [
      missing.length ? `These interests are missing from your ideas: ${missing.join(", ")}. Replace some ideas so every interest is used at least once.` : "",
      dupes.length ? `These ideas are the same type of product as another idea: ${dupes.join(", ")}. Replace them with a different kind of item.` : "",
    ].filter(Boolean);
    try {
      const again = await ask(
        [
          ...messages,
          { role: "assistant", content: first.content },
          {
            role: "user",
            content: `${problems.join(" ")} Keep all other rules. Profile labels: ${profile.facts.map((f) => f.label).join(", ")}.`,
          },
        ],
        extract,
      );
      const retryIdeas = cleanIdeas(again.parsed.ideas, profile);
      const retryMissing = uncovered(interests, retryIdeas);
      const retryDupes = sameTypeDupes(retryIdeas);
      if (retryMissing.length + retryDupes.length < missing.length + dupes.length) {
        ideas = retryIdeas;
        missing = retryMissing;
        dupes = retryDupes;
      }
    } catch (e) {
      console.error("coverage retry failed:", e instanceof Error ? e.message : e);
    }
  }
  // Still two of the same thing? Drop the later one, unless that would leave an interest uncovered.
  for (const d of dupes) {
    const without = ideas.filter((i) => i.name !== d);
    if (uncovered(interests, without).length <= missing.length) ideas = without;
  }

  // "Show more": drop anything already shown.
  if (more) {
    const shown = new Set(previous.map((i) => key(i.name)));
    ideas = ideas.filter((i) => !shown.has(key(i.name)));
  }

  // Server-side guardrail: never show an idea the model itself priced above budget.
  const within = ideas.filter((i) => i.estPrice > 0 && i.estPrice <= prefs.budget).slice(0, 5);
  const removedOverBudget = ideas.length - within.length;

  // Grounding check. If it fails, show the ideas anyway, with evidence from the tags they use.
  let grounded = within;
  let grounding = { checked: false, fixed: 0 };
  try {
    const g = await groundReasons(openai, words, within);
    grounded = g.ideas;
    grounding = { checked: true, fixed: g.fixed };
  } catch (e) {
    console.error("grounding failed:", e instanceof Error ? e.message : e);
  }
  for (const i of grounded) {
    if (!i.evidence?.length) {
      i.evidence = realQuotes(profile.facts.filter((f) => i.covers?.some((c) => key(c) === key(f.label))).map((f) => f.quote), words);
    }
  }

  return {
    ideas: grounded,
    profile,
    removedOverBudget,
    grounding,
    coverage: { interests: interests.length, missing: uncovered(interests, grounded), retried },
  };
}

function dedupe(facts: ProfileFact[]): ProfileFact[] {
  const seen = new Set<string>();
  return facts.filter((f) => (seen.has(key(f.label)) ? false : (seen.add(key(f.label)), true)));
}

function cleanIdeas(raw: z.infer<typeof IdeaSchema>[], profile: Profile): GiftIdea[] {
  const labels = new Map(profile.facts.map((f) => [key(f.label), f.label]));
  return raw.map((i) => ({
    ...i,
    icon: cleanIcon(i.icon),
    covers: [...new Set(i.covers.map((c) => labels.get(key(c))).filter((c): c is string => !!c))],
  }));
}

function uncovered(interests: string[], ideas: GiftIdea[]): string[] {
  const used = new Set(ideas.flatMap((i) => i.covers ?? []).map(key));
  return interests.filter((l) => !used.has(key(l)));
}

const TAIL_GENERIC = new Set(["set", "kit", "collection", "sampler", "bundle", "pack", "box", "gift", "edition", "deluxe"]);
/** The product type of an idea name: its last meaningful word ("Heated throw blanket" -> "blanket"). */
export function productType(name: string): string {
  const words = name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[^a-z]+/)
    .filter(Boolean);
  while (words.length > 1 && TAIL_GENERIC.has(words[words.length - 1])) words.pop();
  const w = words[words.length - 1] ?? "";
  return w.length > 3 ? w.replace(/(ies)$/, "y").replace(/(?<!s)s$/, "") : w;
}

/** Names of ideas whose product type repeats an earlier idea's. */
export function sameTypeDupes(ideas: { name: string }[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const i of ideas) {
    const t = productType(i.name);
    if (t && seen.has(t)) out.push(i.name);
    else if (t) seen.add(t);
  }
  return out;
}
