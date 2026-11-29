// v2 eval: measures what the AI focus promised, against a running GiftWise (local or live).
//
//   node --env-file=.env.local scripts/eval-v2.mjs [baseUrl] [--offers]
//
// Per case it checks:
//   - budget and variety: AI estimates within budget, distinct ideas, categories per set (target >= 3)
//   - grounding: reasons the grounding check rewrote (invented details caught), then an INDEPENDENT judge
//     (a different, stronger model) counts reasons that still contain unsupported claims (target 0)
//   - evidence: share of reasons with a verbatim "Based on what you said" quote
//   - coverage: interests left uncovered, first and after the refinement "More practical" (target 0)
//   - offers (--offers, 1 SerpApi search per case): listings hidden as irrelevant, whether a best price
//     exists, and the judge's share of shown same-item listings that really are that item.
// The judge needs OPENAI_API_KEY in the environment; nothing is printed from it but verdicts.
const base = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3000";
const withOffers = process.argv.includes("--offers");
const verbose = process.argv.includes("--verbose");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",").map(Number);
const JUDGE = process.env.EVAL_JUDGE_MODEL || "gpt-4o";

const cases = [
  { recipient: "Mom", budget: 50, interests: "She likes gardening and mystery novels, and she is always cold." },
  { recipient: "Mom", budget: 50, interests: "loves gardening and audiobooks, has bad knees" },
  { recipient: "Friend", budget: 25, interests: "drinks a lot of tea, just moved to a tiny apartment" },
  { recipient: "Partner", budget: 150, interests: "into film photography and hiking" },
  { recipient: "Coworker", budget: 15, interests: "Secret Santa, I only know he likes coffee" },
  { recipient: "my 12-year-old nephew", budget: 40, interests: "Minecraft, Lego, and science videos" },
  { recipient: "Dad", budget: 100, interests: "grills every weekend and follows baseball" },
  { recipient: "My dad", budget: 100, interests: "My dad likes practical everyday things, being outdoors, classic style, experiences over things, making and learning. Loves grilling." },
];

async function post(path, body) {
  const res = await fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
}

async function judge(system, user, schema) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: JUDGE,
      temperature: 0,
      max_completion_tokens: 800,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_schema", json_schema: { name: "verdict", strict: true, schema } },
    }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error?.message || "judge failed");
  return JSON.parse(j.choices[0].message.content);
}

const verdictList = (field) => ({
  type: "object",
  additionalProperties: false,
  properties: { [field]: { type: "array", items: { type: "boolean" } } },
  required: [field],
});

async function unsupportedCount(words, ideas) {
  const v = await judge(
    "You audit gift reasons. For each reason, answer true if it states or implies ANY fact about the recipient (health, body, age, habits, routines, possessions, life events, preferences) that the shopper's words do not support. Product benefits and reasonable links to what the shopper said are fine. Return one boolean per reason, in order.",
    `Shopper's words: """${words}"""\n\nReasons:\n${ideas.map((i, n) => `${n}. ${i.why}`).join("\n")}`,
    verdictList("unsupported"),
  );
  const flags = v.unsupported.slice(0, ideas.length);
  if (verbose) flags.forEach((f, n) => f && console.log(`    judge flagged: ${ideas[n].why}`));
  return flags.filter(Boolean).length;
}

async function relevantShare(idea, offers) {
  if (!offers.length) return null;
  const v = await judge(
    "For each store listing title, answer true if it is the gift idea itself (the same kind of product a shopper would buy for this idea), false if it is an accessory, a part, a different product, or unrelated. One boolean per listing, in order.",
    `Gift idea: ${idea}\n\nListings:\n${offers.map((o, n) => `${n}. ${o.title}`).join("\n")}`,
    verdictList("relevant"),
  );
  return v.relevant.slice(0, offers.length).filter(Boolean).length / offers.length;
}

// Same product type twice in one set ("Cozy blanket" + "Heated throw blanket"). Mirrors productType() in lib/recommend.ts.
const TAIL = new Set(["set", "kit", "collection", "sampler", "bundle", "pack", "box", "gift", "edition", "deluxe"]);
const ptype = (n) => {
  const w = n.toLowerCase().replace(/\(.*?\)/g, " ").split(/[^a-z]+/).filter(Boolean);
  while (w.length > 1 && TAIL.has(w[w.length - 1])) w.pop();
  const t = w[w.length - 1] ?? "";
  return t.length > 3 ? t.replace(/ies$/, "y").replace(/(?<!s)s$/, "") : t;
};
const dupes = (ideas) => ideas.length - new Set(ideas.map((i) => ptype(i.name))).size;

const pct = (x) => (x == null ? "n/a" : `${Math.round(x * 100)}%`);
const rows = [];
const totals = { reasons: 0, caught: 0, remaining: 0, withEvidence: 0, sets: 0, sets3cat: 0, dupes: 0, uncovered: 0, refineUncovered: 0, best: 0, offerCases: 0, hidden: 0, relevant: [] };

for (const [ci, c] of cases.entries()) {
  if (only && !only.includes(ci)) continue;
  const prefs = { ...c, occasion: "Christmas" };
  const label = `${c.recipient} $${c.budget}`;
  const words = `Gift for: ${prefs.recipient}\nOccasion: Christmas\n${prefs.interests}`;
  const { status, data } = await post("/api/recommend", { prefs });
  if (status !== 200) {
    rows.push({ case: label, error: data.error });
    continue;
  }
  const ideas = data.ideas;
  const within = ideas.filter((i) => i.estPrice <= c.budget).length;
  const cats = new Set(ideas.map((i) => i.category)).size;
  const caught = ideas.filter((i) => i.removedClaims?.length).length;
  if (verbose) {
    console.log(`\n[${label}] ${c.interests}`);
    ideas.forEach((i) => i.removedClaims?.length && console.log(`    check removed: ${i.removedClaims.join(" | ")}`));
  }
  const remaining = await unsupportedCount(words, ideas);
  const withEvidence = ideas.filter((i) => i.evidence?.length).length;

  const r2 = await post("/api/recommend", { prefs, previous: ideas, refinement: "More practical", profile: data.profile });
  const refineMissing = r2.status === 200 ? r2.data.coverage.missing : ["(error)"];

  let offerCols = {};
  if (withOffers) {
    const top = ideas[0];
    const r = await fetch(`${base}/api/offers?${new URLSearchParams({ q: top.searchQuery, max: String(c.budget), idea: top.name })}`);
    const d = await r.json();
    if (r.ok) {
      const same = d.offers.filter((o) => o.tier === "same");
      const share = await relevantShare(top.name, same);
      const hasBest = same.some((o) => o.condition !== "resale");
      totals.offerCases += 1;
      totals.best += hasBest ? 1 : 0;
      totals.hidden += d.hiddenCount;
      if (share != null) totals.relevant.push(share);
      offerCols = { topIdea: top.name, shown: d.offers.length, hidden: d.hiddenCount, bestPrice: hasBest ? "yes" : "no", sameRelevant: pct(share) };
    } else offerCols = { topIdea: top.name, offers: d.error };
  }

  totals.reasons += ideas.length;
  totals.caught += caught;
  totals.remaining += remaining;
  totals.withEvidence += withEvidence;
  totals.sets += 1;
  totals.sets3cat += cats >= 3 ? 1 : 0;
  totals.dupes += dupes(ideas);
  totals.uncovered += data.coverage.missing.length;
  totals.refineUncovered += refineMissing.length;

  rows.push({
    case: label,
    withinBudget: `${within}/${ideas.length}`,
    categories: cats,
    sameType: dupes(ideas),
    tags: data.profile.facts.length,
    caughtByCheck: caught,
    stillUnsupported: remaining,
    evidence: `${withEvidence}/${ideas.length}`,
    uncovered: data.coverage.missing.length,
    afterPractical: refineMissing.length ? refineMissing.join(", ") : 0,
    ...offerCols,
  });
}

console.table(rows);
console.log("\nTotals");
console.log(`  reasons: ${totals.reasons}`);
console.log(`  invented details caught and rewritten by the grounding check: ${totals.caught}`);
console.log(`  reasons still unsupported (independent ${JUDGE} judge): ${totals.remaining} (${pct(totals.remaining / totals.reasons)})`);
console.log(`  reasons with a verbatim quote: ${totals.withEvidence}/${totals.reasons}`);
console.log(`  sets with >= 3 categories: ${totals.sets3cat}/${totals.sets}`);
console.log(`  ideas repeating another idea's product type: ${totals.dupes}`);
console.log(`  interests uncovered: first ${totals.uncovered}, after "More practical" ${totals.refineUncovered}`);
if (withOffers) {
  const avg = totals.relevant.reduce((a, b) => a + b, 0) / Math.max(totals.relevant.length, 1);
  console.log(`  offers: best price found ${totals.best}/${totals.offerCases}, irrelevant listings hidden ${totals.hidden}, same-item listings judged relevant ${pct(avg)}`);
}
