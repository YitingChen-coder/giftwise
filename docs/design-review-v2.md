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

### Re-check after the redesign (13 states × 390/1440, mocked APIs)
States: home, quiz, form error, loading, recommend error, results, editing details, price comparison, price error,
"show more" error, empty gift list, full gift list, "I know what I want". Each was checked for horizontal overflow, page
errors, and an axe-core WCAG 2 A/AA scan.

| Found | Fix |
| --- | --- |
| Light grey "estimate" and "· 6 stores" text (muted at 70–80% opacity) under 4.5:1 contrast | Full muted color |
| Loading steps pulsed between light and dark grey, dipping to 2.3:1 | Steady text; the spinner shows progress |
| Gold "Where to buy" label on cream: 2.3:1 | Burgundy |
| Gift list panel: Tab could leave the open panel; closing left focus on the page body | Focus stays inside while open; Escape closes and returns focus to the Gift list button |

Result: 0 overflow, 0 axe violations, keyboard checks pass. Production build loaded 12 times with no console errors.

## Shop layout pass (Nov 29, after the retest)
Testers asked for something closer to Amazon-style shops, real-looking pictures, a Back button, and more to browse
(`docs/v2-changes.md` §2d). Screenshots: `docs/screenshots/shop/`.

| Looked at | Found | Change |
| --- | --- | --- |
| Header | Two mode tabs only; no way to search from elsewhere | Header search for prices on every page, plus a green category bar (Gift finder, Compare prices, For Mom/Dad/Partner, Under $25, Stocking stuffers, Experiences) that scrolls sideways on phones with a fade at the edge |
| Where am I? | No Back; the browser Back left the site | "← Back" and a breadcrumb on both results pages; views live in the URL (`?v=`), so Back/Forward work and keep your ideas ("Pick up where you left off") |
| Idea pictures | Category emoji, so a recipe book and a plant kit had the same 🎨 | One emoji per product, picked by the AI and checked on the server; the tile is a button that opens real store photos; once prices load the store photo replaces it |
| Phone results | The first idea started about two screens down, below the profile card and tags | Phones show a one-line "Your mom · Up to $50 · Edit · Tags ↓" bar, then the ideas; the full card and tags follow. Laptop layout unchanged |
| Long result lists | No way to narrow 5–10 ideas | Filter chips by kind (with counts) and Sort by price |
| 1280 px | The Christmas countdown was clipped at the end of the bar | Moved into the hero label; the bar shows it only at 1536 px and wider |

Re-check: 14 states (added "sorted") × 390/1440 px, axe-core: **0 violations**; keyboard trap test passes; Back,
Forward, breadcrumb, header search and shortcut flows pass in a scripted browser; production build loaded 12 times
with 0 console errors.

## Polish pass (Nov 29, later): "still rough"
| Found | Change |
| --- | --- |
| Emoji used as UI icons (nav, buttons, search, filter chips, store placeholders) looked cheap and uneven | One line-icon set (`components/Icon.tsx`, Lucide paths); emoji kept only for product pictures |
| Five or six different button looks | One button system in `globals.css`: primary, accent, secondary, ghost; cards share one `.card` style |
| Idea card actions scattered over two lines, "Write a card note" alone at the bottom | Product-card layout: picture left (larger), category pill, title, round ♥ save; an action bar at the bottom with the price on the left (AI estimate or real best price) and Similar · Card note · Compare prices on the right. On phones Compare prices is full width |
| Search button looked broken when the box was empty (faded pink) | Always solid; an empty search just focuses the box |
| Filter bar wrapped to two rows | One row: chips scroll sideways, sort stays on the right |
| Recipient buttons with people emoji | Plain text chips |
| Gold link on the green card: 3.84:1 on hover (axe) | Lighter gold, passes 4.5:1 |

Re-check: 14 states × 390/1440, axe-core **0 violations**, keyboard trap test passes.
