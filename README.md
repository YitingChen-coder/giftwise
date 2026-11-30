# GiftWise

AI gift ideas for U.S. holiday shoppers, plus live price comparison across retailers.

**Core task (v2):** start either way →
- **Help me find a gift:** take a 5-question quiz, pick a theme, or describe them → 5 ideas within budget, each with "Based on what you said" evidence → edit the "What we heard" tags or refine in plain words → compare real prices.
- **I know what I want:** type the product → best price across stores, with a "good price?" verdict against today's stores and alternatives kept apart.
- **Similar products (with tool use) and AI photo check:** ✦ Similar gives 4 alternatives (cheaper, upgrade, other brand, different take), and the model calls a `check_store_price` tool to verify up to 2 of them at real stores; 🔍 AI photo check reads a listing photo and says whether it's what you want and what to confirm.
- **Landing page and navigation:** a landing page with the two ways in; one stage per screen with a step bar; header search goes straight to prices; ← Back and breadcrumbs on every results page, and the browser Back button works (`?v=` in the URL); filter ideas by kind and sort by price.
- **Gift list:** ♡ Save any idea or price → a panel grouped by person with budget progress, Idea / Bought / Wrapped status, the card note, and "Copy list". Stored in this browser only.

- Live app: https://giftwise-fawn.vercel.app
- Proposal: https://giftwise-project-proposal.vercel.app · v2 plan: https://giftwise-project-proposal.vercel.app/v2.html
- **What changed in v2 and why:** `docs/v2-changes.md`
- Eval: `docs/eval-results.md` · Security pass: `docs/security-review.md` · Design review: `docs/design-review-v2.md`
- Issues (v2 plan, stuck points first): https://github.com/YitingChen-coder/giftwise/issues?q=is%3Aissue

## AI pipeline (focus area)

| Step | File | Model call | Guardrail in code |
| --- | --- | --- | --- |
| Ideas + "What we heard" tags | `lib/recommend.ts` | gpt-4o-mini, strict JSON schema, 1,400 tokens | Tags kept only if their quote appears in the shopper's words; ideas over budget dropped; ≥3 categories; every kept interest covered (one retry) |
| Grounding check | `lib/grounding.ts` | gpt-4o-mini, 800 tokens | Evidence must be verbatim; `mostlySaid()` stops false alarms on things the shopper did say |
| Offer matching | `lib/matchOffers.ts` | gpt-4o-mini, 600 tokens | "Same product" and "Other version" need a shared brand/model/product word; best price is chosen in code (same product, new only); falls back to the word rule |
| Card note | `lib/note.ts` | gpt-4o-mini, 300 tokens | Facts only from the tags |
| Similar products (agent with a tool) | `lib/similar.ts` | gpt-4o-mini with **tool calling**: `check_store_price` runs the real store search; first round must check, then the model decides; strict JSON schema for the answer, 700 tokens per round | ≤ 2 checks and 4 rounds; real price replaces the estimate; "cheaper" must be ≥ 5% under the original; repeats and the original don't spend a search |
| AI photo check | `lib/inspect.ts` | gpt-4o-mini vision, 350 tokens | Allowlisted image hosts, fetched server-side, ≤ 1.5 MB |
| Eval | `scripts/eval-v2.mjs`, `scripts/eval-v3.mjs` | gpt-4o as independent judge; tool-use metrics | n/a |

v2 still does **not** show price history: no free source was available, and GiftWise never makes up history.

## Run locally

```bash
npm install
cp .env.example .env.local   # then add your own keys
node --env-file=.env.local scripts/test-openai.mjs     # checks the OpenAI key
node --env-file=.env.local scripts/test-serpapi.mjs    # checks SerpApi (uses 1 search)
npm run dev
# eval (local server started with RATE_LIMIT_OFF=1 npm run dev):
node --env-file=.env.local scripts/eval-v2.mjs http://localhost:3000 --offers --verbose
```

## How it works

- `app/api/recommend/route.ts` → `lib/recommend.ts` → `lib/grounding.ts`: ideas, tags, coverage, grounding.
- `app/api/offers/route.ts` → `lib/offers.ts` (SerpApi `google_shopping_light`, 6 h cache, resale detection, price stats) → `lib/matchOffers.ts` (tiers).
- `app/api/note/route.ts` → `lib/note.ts`.
- `app/api/similar/route.ts` → `lib/similar.ts` (4 alternatives, one per angle, product facts only).
- `app/api/inspect/route.ts` → `lib/inspect.ts` (photo check; allowlisted image hosts, fetched and size-checked server-side, gpt-4o-mini vision at low detail).
- UI: `components/AppShell.tsx` (header search, category bar, URL-based views), `Crumbs.tsx`, `components/GiftFinder.tsx` (find path, filter/sort), `Inspire.tsx` (quiz and themes), `ProfileCard.tsx` (tags), `Offers.tsx` (comparison), `KnowPath.tsx` (I know what I want), `GiftNote.tsx`.

## Security and cost

- API keys live only in `.env.local` (git-ignored) and Vercel environment variables. All calls to OpenAI and SerpApi happen on the server, so keys never reach the browser.
- `.claude/settings.json` denies agents read access to `.env*` files.
- No database in v2 (accounts deferred), so there is no row-level security to set up. When Supabase arrives, RLS goes on for every table.
- Security pass (v2 and v1): `docs/security-review.md`.
- OpenAI has a monthly spending limit. SerpApi stays on the free plan (250 searches/month). Both routes are rate-limited per IP.
