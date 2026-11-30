# What changed from v1 to v2, and why

GiftWise v2 (live: https://giftwise-fawn.vercel.app). Focus area: **AI**. The standard I set in the proposal was
trust: recommendations grounded in what the shopper said, and prices grounded in real listings.

Each change links to a problem a tester hit, something I saw in my own walkthrough, or a question from class.

## 1. Fixes where people got stuck

| Change | Why (evidence from v1) | Issue |
| --- | --- | --- |
| **The price comparison answers first.** A gold "Best price $X at Store" card with a View button, then a table: store · listing · delivery · price. On phones it stacks into one card per store. | Tester 2: "the comparison could be more obvious." It's the step that answers "where should I buy it?" | #1 |
| **"Is this a good price?" without inventing history.** A verdict against today's other stores: "Good price: 14% below the typical price ($35.71) across 5 stores today." With fewer than 3 stores, it says it can't judge. | Proposal pillar 3 ("Is this a good price?"). No free history source exists, and GiftWise never makes history up. | #13 |
| **Resale and used listings are labelled** (Mercari, eBay individual sellers, Unclaimed Baggage, refurbished, open box…) and can never be the best price. | Walkthrough: Mercari and eBay resellers looked like stores. Testing v2 also found a "best price" Kindle from Unclaimed Baggage. | #2 |
| **Grounding check on every reason.** A second model pass removes claims about the recipient that the shopper never made, and the card says what it removed ("Reason edited"). | Walkthrough: one reason said "not straining her knees", which I never wrote. | #3 |
| **"Based on what you said"** under each reason quotes the shopper's own words. The server keeps only quotes that really appear in what they typed. | Makes grounding visible, so trust doesn't rely on taking the AI's word. | #3 |
| **"What we heard" tags.** The AI's reading of the description as editable tags: ★ must include, × leave out, + add. Every kept interest must appear in at least one idea, with one retry if not. | "More practical" silently dropped the mystery-novel interest. | #4 |
| **AI offer matching in tiers:** same product · other version · alternative · hidden (irrelevant). Only same-product, new listings count for best price. Hidden listings can be opened and checked. | The Mickey Mouse tote for "gardening tool set"; the class question "is an iPhone similar to any smartphone?" | #5 |

## 2. What's next in the plan

| Change | Why | Issue |
| --- | --- | --- |
| **Two ways in.** "Help me find a gift" or "I know what I want". The second skips the questions and goes straight to the comparison, with up to 3 "Worth a look instead" alternatives kept apart from the prices. | Tester 3: "if I already know what I want, it should be more focused." Class question: don't hijack a shopper who has already decided. | #6 |
| **This-or-that quiz and theme tiles** for shoppers with no idea yet. | Testers 1 and 3 wanted inspiration before typing anything. | #6 |
| **Variety:** a category on each idea (at least 3 per set) and "Show 5 more ideas". | Tester 1: "the variety could be richer." | #7 |
| **AI card note** in warm / funny / short tones, from the same tags and with no invented memories. | Finishes the journey from "who is it for" to "what do I write in the card". | #14 |

## 2b. Redesign and a gift list (Nov 28, after my own review)
Looking at the finished v2 as a whole, it still read as one long, narrow form that did one thing. So:

| Change | Why | Issue |
| --- | --- | --- |
| **Gift list** (the shortlist, grown up). ♡ Save on any idea or any price check. A side panel groups saved gifts by person, shows planned spend against each person's budget (and warns when the gifts together go over), tracks each gift as Idea → Bought → Wrapped, keeps the card note with the gift, and copies the whole list as text. Comparing prices on a saved idea updates its real price. Saved in this browser only. | The plan's stretch goal #8. Holiday shopping is several people and several days, and nothing in v1 or v2 survived a page reload. | #8 |
| **Layout uses the screen.** Laptop: hero beside the form; results with a sticky "Shopping for" sidebar (details, check, tags) beside the ideas. The two ways in moved to the top bar, so the home page has one clear action. | At 1440 px everything sat in a 768 px column; after the first search the form still pushed the results down. | #8 |
| **Idea cards with a face.** Each category has its own color and emoji; once prices load, the product photo replaces the emoji. Save, compare, and card note sit on every card. | Cards were text-only and looked alike, which hid the variety the AI now produces. | #8 |
| **After the first search, the form folds into a summary** ("Your mom · up to $50 · Christmas · Edit details"). | Less scrolling between changing details and reading ideas. | #8 |

## 2c. Similar products, AI photo check, friendlier price results (Nov 28, night)
Feedback after the redesign: (1) not enough "similar product" suggestions; (2) the UI still felt plain; (3) searches
sometimes came back empty with no pictures, and an AI button to analyze a product photo would help.

| Change | Answers | Issue |
| --- | --- | --- |
| **✦ Similar** on every idea and after every "I know what I want" search: 4 AI suggestions, one per angle (cheaper, upgrade, other brand, different take). "Add & compare" puts it in the list next to the original and opens real prices. | (1) | #15 |
| **Empty results lead somewhere.** Instead of a paragraph, the empty state explains why (accessories only, over budget, or not sold in stores) and offers "See similar products you can buy". In "I know what I want", similar products load automatically and the heading becomes "No exact match. Try one of these". | (3) | #15 |
| **🔍 AI photo check** on every listing with a photo: what the photo shows, whether it matches what you're looking for, 2–3 things to confirm before buying, and a gift tip. | (3) | #16 |
| **More pictures, less text.** "Worth a look instead" became photo cards; missing photos show a 🛍️ placeholder instead of an empty box; the best-price photo is bigger; the long pricing note folds into "How we compare prices"; the button now says "Compare prices & photos". Similar products swipe sideways on phones. | (2), (3) | #15 |

Why photos still appear only after "Compare prices": photos come from the store search, and the free SerpApi plan
allows 250 searches a month. Searching all 5 ideas up front costs 5 per visit, so about 50 visits a month, and the
fair alone could use that up.

## 2d. Shop-style navigation, real-looking pictures, more to browse (Nov 29, retest)
At the retest, the three testers said the v1 problems were basically fixed, then raised new ones: (1) the two ways in are good but the layout is rough; borrow from Amazon and
other shops; (2) the first card's picture didn't look real, as if picked at random (a 🎨 palette on both a recipe
book and a plant kit, because the picture came from the category, not the product); (3) not user-friendly: no Back,
no way to tell where you are; (4) more inspiration and features. One of them typed "46" as the recipient, and the
results said "Your 46".

| Change | Answers |
| --- | --- |
| **Shop layout.** A search bar in the header ("Search any gift to compare prices") goes straight to prices from anywhere. A green category bar underneath: Gift finder, Compare prices, then shortcuts (For Mom, For Dad, For Partner, Under $25, Stocking stuffers, Experiences) that fill in the form. A Christmas countdown sits on the right. | (1), (4) |
| **A picture per product.** The AI now picks one emoji for each idea (📚 recipe book, 🌱 herb kit, ☕ tea mug); the server keeps it only if it is a single emoji. Tapping it opens the real store photos and prices, and once prices load the store's photo replaces it. Similar products get one too. | (2) |
| **Back and breadcrumbs.** Every results page starts with "← Back" and a trail (Home › Gift finder › Ideas for your mom). The view is in the URL (`?v=ideas`, `?v=price`), so the browser's Back and Forward buttons work, and going back keeps your ideas: "Pick up where you left off: 5 ideas for your mom →". | (3) |
| **Filter and sort ideas.** A bar above the ideas: All / Practical / Personal / For their hobby / A treat (with counts), and Sort: best match, price low to high, high to low (real price once compared, else the estimate). | (1), (4) |
| **More to browse.** 8 gift guides on the home page (added The home cook, Tea & coffee lover, Just moved, Game night), each with a one-line description. "Compare prices" opens with a "Popular gifts to price-check" grid (8 products) and a "Not sure what to get?" link back to the gift finder. | (4) |
| **Recipient must be words.** "46" now gets "Who is it for? Use words, like 'my sister' or 'a friend who's 46'", checked in the form and again on the server. | bug |

Why still not real photos up front: the same SerpApi limit as in 2c. The product emoji is honest about being an
illustration, and the real photo is one tap away on the picture itself.

Screenshots: `docs/screenshots/shop/`. Checked: 14 states × 390/1440 px with axe (0 violations), keyboard trap in the
gift list, Back/Forward/breadcrumb/header-search flows, and 12 production loads with 0 console errors.

## 2e. A landing page, one stage at a time, clearer buttons (Nov 30, written feedback)
Written feedback after the polish pass: (1) a first-time visitor "may struggle to focus on what needs to be done at
each stage when so much is presented at once", so add a landing page; (2) liked that prices come with a verdict on how
representative they are; (3) it's unclear which pills are static information and which are buttons; (4) the "For Mom",
"For Dad" links in the top bar were confusing: on shops those open a new page, here they only filled in the same form,
which isn't better than using the form.

| Change | Answers |
| --- | --- |
| **Landing page** at `/`: one headline, two large choices (Help me find a gift / I know what I want), "How it works" in three steps, and a static example of a price result with its verdict and a resale listing kept out. Nothing to fill in. | (1), (2) |
| **One stage per screen.** The gift finder (`?v=find`) is now just a step bar (1 Describe them · 2 Choose ideas · 3 Compare prices), one question ("Who are you shopping for?") and the form. The quiz and gift guides fold into "Not sure what to write?" under the form. Results show the step bar too; it moves to step 3 when a price comparison is open. | (1) |
| **Top bar shortcuts removed.** The green bar has only the two sections, Find a gift and Compare prices, plus the Christmas countdown. | (4) |
| **Pill vs. button rule.** Anything you can press is a rounded button with a border or fill, a hover state, and a hand cursor (set globally for buttons, summaries and selects). Information is never a pill: category labels became colored text with a dot, "Same product" / "Resale / used" / similar-product angles / photo-check results became small square-cornered tags, the page eyebrows lost their outlined pill, and quotes in "Based on what you said" are plain highlighted text. | (3) |

## 2f. AI that checks real stores (tool use), shop filters, gift inspiration, a holiday look (Nov 30)
Feedback: (1) learn from Amazon's sidebar: price ranges and types to filter by; (2) "Find a gift" was only a form;
add inspiration, like what suits Mom (a blanket, with a price) or Dad; (3) keep today's background by default, but
look a little like Christmas when Christmas is the next holiday. And, for the AI focus: the brief asks for an app
that calls models "with tools".

| Change | Answers |
| --- | --- |
| **Tool use.** "Similar products" is now a small agent: the model can call `check_store_price` (real store search) on up to 2 of its suggestions, uses the real price, and swaps out anything stores don't sell. Checked items show the store's photo, price and "Store price, checked now"; a line says how many it checked. Eval in `docs/eval-results.md`. | AI focus |
| **Filter sidebar.** Price comparison results: Price (Under $25, $25 to $50…), Condition (New / Resale or used), Match (Same product / Other version / Alternative), with counts, "Clear all", and a note when filters hide listings. Filters only change what's listed: the best price and its verdict always use every listing. Gift-idea results: Price and Kind of gift in the sidebar (phones keep the one-row chips). | (1) |
| **Gift inspiration** on the Find a gift page, under the form: tabs For Mom / Dad / Partner / Friend / Coworker / Kids, four popular picks each with a typical price (labelled "typical"), "See prices" for today's real prices, and "Get ideas picked for your mom instead". | (2) |
| **Unusually low prices can't be the "best price".** Found while recording the demo: a $2.09 "Garden Tool Set" at fab.com became the best price, with "Good price: 94% below the typical price". Now a same-item listing under 40% of the other stores' median (with 3+ to compare) is labelled "Unusually low, check first", stays in the table, and is kept out of the best price and the verdict. | honesty |
| **Holiday look.** `lib/season.ts` finds the next gift-giving day (Christmas, Valentine's, Mother's and Father's Day). Before Christmas: faint snowflakes, a red-and-green glow, and a ribbon stripe under the green bar; the bar counts down to that day. The rest of the year the default background. `?season=valentine` (or `none`) previews another look. | (3) |

## 2g. More listings and more stores per search (Nov 30, tester feedback: "searching for clothes shows too few")

| What testers saw | What changed |
| --- | --- |
| Searching for clothing (e.g. "fleece jacket") showed at most 8 listings and 3 alternatives. Each Google Shopping search actually returns 40 listings from about 17 stores, plus about 25 more in Google's related style groups, but we only checked the first 16 and kept one listing per store. | The AI relevance check now reads up to 36 listings, including Google's related groups ("Women's fleece jackets", "Full-zip", "Deals"), which cost **no extra search**. The price comparison still takes one listing per store (so it spans stores); other versions and alternatives allow up to 3 per store. "fleece jacket": **22 listings from 14 stores** (was at most 8). |
| Close-but-different products were hard to browse. | "Worth a look" (3 cards) became **More to explore**: every close match and related style, with chips per Google style group, the first 6 shown and "Show all". The compare-prices sidebar gains a **Store** filter. The best price and verdict still use only same-item, new listings. |

## 2h. Paste a product link to compare it (Nov 30, instructor feedback)

> "Would a user who knows exactly what they want be able to use this as a comparison tool? For example, providing a link to an exact product on Amazon, and then seeing the other retailers selling it, with the different pricing?"

| What changed | How it works |
| --- | --- |
| Both search boxes accept a **product link** (Amazon, Walmart, Target, Best Buy, and other stores), including `amzn.to` / `a.co` short links. | `lib/productLink.ts` + `POST /api/link`. Amazon links with a product ID: one SerpApi Amazon lookup gives the exact title, brand, **Amazon's price** and photo (cached 6 h). Other stores: the product name is read from the link itself (`/ip/Fiskars-Ergonomic-Garden-Tool-Set-3-Piece/…`), with no page fetch. Short links: only the redirect target is read, for those two hosts only. |
| A **"Your link"** card above the price comparison: the pasted store's price next to the best price elsewhere for the same item, new. | "Save $15.11 (35%): $28 at …, vs. $43.11 on Amazon", or "Amazon is already the best price we found", or "No other store sells this exact item new today". When the store's price can't be read, its listing in today's results is used, if there is one. |
| Sizes kept honest. | The store search drops sizes and counts ("3 Cup", "1 EA"), which narrowed Google's results to unrelated coffee makers; listings are still matched against the full name. A listing that names another size ("8 cup" vs "3 Cup") can't be "same product" or the best price (`sizeConflict` in `lib/matchOffers.ts`). The labeller also no longer calls another model of the same brand ("Bodum Columbia" vs "Chambord") the same product. |
| Found while testing on production | Reading more listings (2g) put 34 titles into one AI relevance call, and the model labelled only 8, so the app silently fell back to word matching. The check now runs in **batches of 12 in parallel** (about 2.6 s); a failed batch falls back on its own, and the word rule now has the same guards (shared name word, size). The cost budget counts the extra calls. |
| Known limit | Google Shopping hardly lists Amazon's own devices (Echo, Kindle), so for those the card honestly says no other store sells the item. |

## 3. Evidence it works (`docs/eval-results.md`)
- Reasons with a claim the shopper never made, judged by an independent gpt-4o: **15% → 8%** after the fixes the eval prompted. 22 invented details were caught and rewritten before shoppers saw them.
- 40/40 reasons show a verbatim quote. 8/8 idea sets cover at least 3 categories. 0 interests dropped after "More practical".
- Offers: 86% of "same product" listings judged correct by the judge, and 23 irrelevant listings hidden.

## 4. Not in v2, on purpose
- **Accounts, synced lists, Supabase:** no tester asked for an account, and it adds real security work. The gift list stays on the device for now; syncing it is the first reason to add accounts after Dec 1.
- **Price history:** still no free, permitted source. Once a database exists, GiftWise will record the prices it observes itself.

## 5. Security and cost
See `docs/security-review.md`: stateless routes (no accounts and no stored personal data), per-IP plus global
rate limits, a token cap on every model call, keys out of the repo, an agent deny rule for `.env`, and an OpenAI spending limit.
