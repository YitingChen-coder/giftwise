# Design review: v2 (November 28, 2026)

Every page and state checked at **390 px** (phone) and **1440 px** (laptop) with Playwright screenshots. Errors and
empty results were triggered with mocked API responses, so no quota was used.

| Page / state | 390 | 1440 | Issue found | Fix |
| --- | --- | --- | --- | --- |
| Home: two ways in, quiz card, theme tiles | ✓ | ✓ | "I know what I want" icon (⌕) rendered too small to read | Replaced with →, same weight as ✦ |
| Gift quiz (8 steps, progress bar, back, close) | ✓ | ✓ | Quiz answers became long tags ("would rather do something than own somet…") | Answers are now short phrases ("experiences over things") |
| Form validation error | ✓ | ✓ | none | |
| Recommend error (502) | ✓ | ✓ | The page had already scrolled to the empty results area, so the error beside the button was off-screen | On error, scroll the error into view |
| Loading ideas (skeleton) | ✓ | ✓ | Copy didn't explain the longer wait from the new check | "...then checking every reason against your own words…" |
| Results: profile tags, check line, evidence, categories | ✓ | ✓ | Tag counts "✓ 2" were unclear | "✓ 2 ideas" / "not used" |
| Price comparison: best price, verdict, table, alternatives | ✓ | ✓ | Mobile rows put the price before the store; store names truncated on desktop | Explicit grid placement on mobile; wider store column |
| Price comparison: loading | ✓ | ✓ | Spinner only | Added 3 skeleton rows |
| Price comparison: error | ✓ | ✓ | No way to retry without reloading | "Try again" button (hidden for quota and setup errors, where retrying can't help) |
| Price comparison: no matching listings | ✓ | ✓ | Said "no listings" when listings were found but all hidden as not-this-item | Explains what happened, links to "I know what I want", and "See the N hidden listings" |
| I know what I want: empty, loading, results, error | ✓ | ✓ | No retry on error | Same "Try again" |
| Card note | ✓ | ✓ | none | |
| Footer | ✓ | ✓ | Still said "GiftWise v1" | "v2" |

## Hierarchy notes
- On every results card the next step is one obvious dark button ("Compare prices"). Secondary actions (card note,
  hidden listings, edit reason) are text-weight links.
- In the price panel, the answer comes first (best price + verdict), then the evidence (table), then caveats (footnote).
- Burgundy is used only for primary actions and warnings; forest for selection and success; gold for "best".


## Redesign pass (Nov 28, evening)

After the review above, I judged the page by eye instead of by state: it looked plain, and it read as one form.
Before/after screenshots at 390 and 1440 with mocked APIs (no quota used).

| Problem (before) | Change (after) |
| --- | --- |
| 1440 px: a 768 px column with empty sides; 6 stacked boxes of equal weight on the home page | Two columns: hero + quiz/themes beside the form. Mode switch moved to the top bar. |
| Results stayed below the full form; the form pushed ideas down | Form folds into a "Shopping for" card with Edit details; on laptops it sits in a sticky sidebar with the AI check and tags |
| Text-only cards that all looked the same | Category color + emoji tile (product photo once prices load), category label, Save on every card |
| Small glyph icons (✿ ☕ ☺ ✉) read as broken characters | Emoji for people, themes, and categories |
| Phone: the 3 promise cards pushed the form far down | Promises collapse to 3 short titles on phones |
| Phone: card icon column squeezed titles to 2 words per line | Icon, title, and Save share one row; body text runs full width |
| Nothing to keep | Gift list panel: per-person budget bar, Idea/Bought/Wrapped, notes, copy as text; empty state explains how to start |

Screenshots: `docs/screenshots/redesign/` (before-*/after-*).
