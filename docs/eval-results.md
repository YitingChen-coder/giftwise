# Tool use: similar products check real stores (November 30, 2026)

**What changed.** `lib/similar.ts` now gives the model one tool, `check_store_price(product)`, which runs the real
store search (`findOffers`: SerpApi Google Shopping + the AI match check, 6 h cache). The model decides which of its 4
suggestions to check, at most 2 per answer (each check is one search on a free plan), and must replace a suggestion
when the check finds no new listing or a real price that breaks a rule. A checked item shows the real price, store and
photo ("Store price, checked now"); the rest stay labelled "AI estimate". Guards in code: at most 2 checks and 4 rounds,
700 tokens per round, a repeated product is answered from the first check, checking the original product is refused
without spending a search, and a real price always replaces the model's number before the price rules run.

Script: `node scripts/eval-v3.mjs http://localhost:3000` (same 8 originals as below; ~15 searches per run).

| Metric (8 originals) | Tools offered, model free to skip | First check required | + dedupe and name matching | + brand must match (final) |
| --- | --- | --- | --- | --- |
| Answers that used the tool | 0/2 (spot check) | 8/8 | 8/8 | **8/8** |
| Tool calls per answer | 0 | 1.8 | 1.9 | 1.8 |
| Checks that found a new listing | n/a | 4/14 | 7/15 | **6/14** |
| Suggestions shown with a real store price | 0 | 2/28 | 7/31 | **7/28** |
| Over the limit / repeating the original / "cheaper" not cheaper | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | **0 / 0 / 0** |
| Sets with all four angles | 7/8 | 6/8 | 7/8 | 6/8 |

What we learned: (1) with `tool_choice: "auto"`, gpt-4o-mini answered from memory every time, so the first round now
requires one check and later rounds are the model's choice; (2) the model once checked the same product twice, and
sometimes forgot to say which item a check belonged to, so the server now dedupes checks and matches a check to an
item by its product words; (3) about half of specific branded products have no new listing in Google's free results
(the same limit as the Kindle demo), and the model replaces those instead of showing a guess as a price; (4) a live
test on the deployed site showed the name matching was too loose: a check of "SterlingPro French Press" priced a
"KONA French Press" the model swapped in. Matching by name now also requires the brand (first word) to match.

# Follow-up: brand guard on offer matching (November 29, 2026)

Found while picking a demo product: for "Stanley Quencher 40 oz", the match check called an **RTIC** tumbler the same
product, so it became the "best price". Fix in `lib/matchOffers.ts`: a listing labelled "same" or "another version"
must share a brand, model, or product word with what was asked for (allowing endings: garden ~ gardening), or it
drops to "alternative". 9/9 hand cases pass (RTIC vs Stanley → alternative; "Fiskars Garden Tool Set" for "gardening
tool set" → still same). Re-ran `eval-v2.mjs --offers` (8 searches):

| Metric | Before (Nov 28) | After the guard |
| --- | --- | --- |
| Top idea has a new, same-item best price | 6/8 | 7/8 |
| Same-item listings the judge agrees are the item | 86% | 96% |
| Reasons judged unsupported | 3/40 (8%) | 5/40 (13%), within the 8–15% run-to-run range |
| Within budget / ≥ 3 categories / same-type repeats / uncovered interests | 40/40 · 8/8 · 0 · 0 | 40/40 · 8/8 · 0 · 0 |

Also learned: Google Shopping's free "light" results often leave out a brand's own listing (Stanley, YETI, Ember, and
Kindle all came back with alternatives only), so the demo uses "Bodum French press", which returns the item at 4 stores.

# v3 features eval: similar products and AI photo check (November 28, 2026, night)

Script: `node scripts/eval-v3.mjs http://localhost:3000 --offers=<saved /api/offers response>` (no new SerpApi searches:
photos come from a saved search for "gardening gloves").

**Similar products** (8 originals from $15 to "any price"): 8/8 answered, 32 suggestions, **0 over the price limit,
0 repeating the original, 8/8 sets with all four angles** (cheaper, upgrade, other brand, different take).
Problems found by reading them: two suggestions were wrong. "ChiliPad Sleep System ~$49.99" is really several hundred
dollars, and "Canon EOS Rebel T7" was offered as a *film* camera upgrade, but it's digital. That's why the cards say
"Prices are AI estimates until you compare", and picking one runs a real price check before anyone buys.

**AI photo check** (6 real listing photos, each asked twice): with the right idea ("gardening gloves") **6/6 said
yes**; with an unrelated idea ("heated throw blanket") **6/6 said no**. Every description matched the photo (colors,
long cuffs, leather palm). Limit: this shows it won't call an unrelated item a match. It doesn't yet test near misses
(gloves vs. a gardening tool set).

**Follow-up, same night.** Reading the suggestions also showed a "cheaper" item that wasn't cheaper (Book of the Month,
$49.99, for a $50 budget). Fix: the app now sends what the original costs (the real best price once compared, else the
AI estimate), and the server drops any "cheaper" item that isn't at least 5% under it. The photo check also got a
near-miss test (same hobby, different product).

| Metric | First run | After the fix |
| --- | --- | --- |
| "Cheaper" suggestions that aren't cheaper than the original | not measured (1 seen live) | **0 / 8** |
| Suggestions over the price limit / repeating the original | 0 / 0 | 0 / 0 |
| Sets with all four angles | 8/8 | 7/8 ("Film camera" kept 2 of 4 after the price rules) |
| Photo check, near miss: glove photos asked as "gardening tool set" | not tested | **6/6 said no** |

Still wrong sometimes: the AI's price *estimates* for unfamiliar products (ChiliPad again, at ~$50). Rules can only
check the estimate against itself, so the real check stays the same: "Compare prices" before buying.

# Follow-up: same-type duplicates (November 28, 2026, evening)

A real run on the live site returned both "Cozy blanket" and "Heated throw blanket" for one person. The prompt said
"distinct" but the model treated two blankets as different ideas.

**Fix:** a prompt rule (no two ideas of the same product type), plus a code check, `sameTypeDupes()` in
`lib/recommend.ts`: it compares each name's head noun ("Heated throw blanket" → blanket), shares the one existing retry
with the coverage check, and if a duplicate survives the retry it drops the later one, unless that would leave an
interest uncovered. The eval now counts same-type repeats.

| Metric (8 cases, no offers) | Before | After |
| --- | --- | --- |
| Ideas repeating another idea's product type | 1 in 3 manual runs of the walkthrough case | **0 / 40** |
| Sets with ≥ 3 categories | 8/8 | 8/8 |
| Interests uncovered (first / after "More practical") | 0 / 0 | 0 / 0 |
| Reasons judged unsupported | 3/40 (8%) | 6/40 (15%) in the full run; **2/25 (8%)** on a re-run of the 5 flagged cases |

The unsupported count moves between runs (ideas use temperature 0.7, so each run gets different ideas). The flagged reasons
in the re-run were borderline ("a mug themed around audiobooks would be fun and practical"; "to keep his Lego sets
organized"), not invented health or habit details. One known false positive came back: "easier on her knees" was
removed although the shopper wrote "has bad knees". The check is still stricter than it needs to be: it removes a
true detail rather than letting a false one through.

# Recommendation eval v2: November 28, 2026

Script: `node --env-file=.env.local scripts/eval-v2.mjs http://localhost:3000 --offers --verbose`
(local dev server with `RATE_LIMIT_OFF=1`, which is ignored in production builds).
Models: gpt-4o-mini for ideas, the grounding check, and offer matching. **Judge: gpt-4o**, a different and stronger
model that sees only the shopper's words and the final reasons, never GiftWise's own check.
Offers: SerpApi `google_shopping_light`, U.S., top idea per case (1 search each).

8 cases: the 6 from v1, the walkthrough case (mom: gardening, mystery novels, always cold), and a quiz-style case.

## Headline numbers

| What the proposal promised | v1 (Nov 17) | v2 first run | v2 after fixes |
| --- | --- | --- | --- |
| AI estimates within budget | 30/30 | 40/40 | 40/40 |
| Reasons with unsupported claims (independent judge) | not measured (1 seen by hand: "knees") | 6/40 (15%) | **3/40 (8%)** |
| Invented details caught and rewritten before the shopper sees them | no check | 6 | 22 |
| Reasons showing the shopper's own words as evidence | 0 | 40/40 | 40/40 |
| Sets with at least 3 gift categories | not measured | 8/8 | 8/8 |
| Interests dropped after "More practical" | 1 seen by hand (mystery novels) | 0 | 0 |
| Top idea has a new, same-item best price | 8/12 had any listing | 5/8 | 6/8 |
| Same-item listings the judge agrees are the item | not measured | 98% (5 cases) | 86% (6 cases) |
| Irrelevant listings hidden (accessories, other products) | none hidden | 44 | 23 |

## Per case (v2 after fixes)

| Case | Within budget | Categories | Caught by check | Still unsupported | Uncovered after "More practical" | Top idea | Shown / hidden | Best price | Same-item relevant |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mom $50 (gardening, mysteries, cold) | 5/5 | 3 | 4 | 0 | 0 | Gardening Tool Set | 8 / 0 | yes | 100% |
| Mom $50 (gardening, audiobooks, bad knees) | 5/5 | 4 | 1 | 0 | 0 | Gardening Kneeler and Seat | 8 / 1 | yes | 100% |
| Friend $25 | 5/5 | 3 | 4 | 0 | 0 | Tea Sampler Set | 7 / 9 | yes | 100% |
| Partner $150 | 5/5 | 5 | 0 | 0 | 0 | Film Photography Starter Kit | 8 / 4 | yes | 67% |
| Coworker $15 | 5/5 | 3 | 3 | 2 | 0 | Coffee Mug | 4 / 2 | no | n/a |
| Nephew (12) $40 | 5/5 | 4 | 4 | 1 | 0 | Minecraft LEGO Set | 8 / 0 | yes | 50% |
| Dad $100 | 5/5 | 5 | 5 | 0 | 0 | Grill Tool Set | 7 / 7 | no | n/a |
| Quiz-style dad $100 | 5/5 | 4 | 1 | 0 | 0 | Portable Grill | 8 / 0 | yes | 100% |

## What the first run found, and what changed

1. **The check deleted things the shopper did say.** For "has bad knees", it removed "her bad knees" three times.
   The prompt's own example was about knees, which made the model treat every knee mention as invented.
   Fix: new examples, an explicit "anything the shopper said is supported, including health details", and a
   server-side guard (`mostlySaid` in `lib/grounding.ts`): a flagged claim whose key words are mostly in the
   shopper's words is ignored, unless it adds a habit or place word they never used ("daily", "on the go", "at work").
2. **The check missed small invented habits.** For "I only know he likes coffee", reasons said "his daily coffee
   on the go" and "his favorite beverage". Fix: the habit/frequency/place rule above, with an example.
3. **Whole searches were hidden, correctly.** For "portable grill tool set", Google returned 16 kitchen utensil
   sets; for "minecraft lego set", 16 magnetic block sets. The match check hid them all, so the card showed
   nothing and didn't say why. Fix: the panel now says the store search returned N listings and none were this
   item, and "See the hidden listings" shows them, so filtering is never a black box.

## What this says

- Grounding is now measurable, and the trend is right: 15% → 8% of reasons with a claim the shopper never made,
  as judged by a different model. The rest are mild ("practical for jotting down notes" for someone who likes coffee).
- The check now leans strict. Some rewrites drop harmless paraphrases ("lives in a small space" for "just moved to
  a tiny apartment"). For a trust-focused product, a plainer reason is a better failure than an invented one.
- Interest coverage holds through refinement in every case, so "More practical" no longer drops an interest.
- Offer matching does its job on generic ideas. It is weakest when Google's results are already off-target
  (LEGO sets and Apple products are often missing from the free Light engine's results).

## Limits

8 hand-written cases, one run each. The models are non-deterministic, so numbers vary between runs. The judge is also
an LLM. It is stronger and independent of GiftWise's check, but it is not a human rater.

---

# Recommendation eval v1: November 17, 2026

Run against the live app: `node scripts/eval-recommend.mjs https://giftwise-fawn.vercel.app --offers`
Model: gpt-4o-mini. Offers: SerpApi `google_shopping_light`, U.S.

| Case | Ideas | AI est. within budget | Dropped by guard | Distinct | Mentions interests | "A bit cheaper" lowers avg | Real offers in budget (top 2 ideas) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mom $50 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 2/2 |
| Friend $25 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 2/2 |
| Partner $150 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 1/2 |
| Coworker $15 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 0/2 |
| Nephew (12) $40 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 1/2 |
| Dad $100 | 5 | 5/5 | 0 | 5/5 | 5/5 | yes | 2/2 |

## What this says
- The model respects the budget *in its own estimates* every time, and refinement works.
- **Verified-price coverage is 8/12 (67%).** The AI estimate is not the real price. Low budgets ($15) and niche ideas often have no real listing within budget.
- "Mentions interests" is a keyword check, so it is a weak signal of relevance. Real users judge relevance better (see user testing).

## Limits
6 hand-written cases, one run each. The model is non-deterministic, so the numbers will vary between runs.
