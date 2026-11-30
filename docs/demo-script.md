# Project fair demo (about 3 minutes)

**Setup:** laptop on https://giftwise-fawn.vercel.app, window about 1280 px wide. Run each flow once in the morning so
offers are cached (6 h) and SerpApi quota isn't spent live. A phone is handy to show the mobile layout.

## Morning of the fair (10 min)
- [ ] Open https://giftwise-fawn.vercel.app in a clean browser window, about 1280 px wide; zoom 110% for the room.
- [ ] Run the demo once end to end (Mom · $50 · gardening/mystery/cold → Compare on 1–2 ideas → Bodum French press). This warms the
      price cache and confirms OpenAI and SerpApi both answer.
- [ ] Then open the Gift list and **Clear list**, so the badge starts at 0.
- [ ] Have `docs/fair/demo-backup.webm` open in another tab (about 105 s, recorded on the live site on Nov 30: landing page, filters, the AI checking real stores: shortcuts, photo check, sort, header search, Back). If Wi-Fi fails,
      play it and narrate the same script.
- [ ] Print or show `docs/fair/giftwise-qr.png` so visitors can try it on their phones.
- [ ] Store results change day to day (Nov 29: Bodum at 4 stores; Nov 30: 1). In the morning run, if Bodum shows no
      best price or only 1 store, use the first of these that shows 3+ stores: "Fiskars garden tool set", "gardening
      gloves", "heated throw blanket". Similar products now spend up to 2 searches (the AI checks real stores).
- [ ] Check SerpApi searches left this month (dashboard; free plan is 250/month, 205 left on Nov 29). Under ~15 → skip
      the French press step live. Each "Compare prices" or search uses 1 (repeats within 6 h are cached and free).

## 0:00 The problem (15 s)
"Holiday shoppers ask two things: *what should I buy?* and *where should I buy it?* AI gift lists sound great but
make things up. GiftWise's focus is AI you can check."

## 0:15 Find a gift: grounded ideas (75 s)
1. Start on the **landing page**: "one decision at a time." Tap **Help me find a gift** → the step bar shows Describe them →
   Mom · $50 · "She likes gardening and mystery novels, and she is always cold." → Find gift ideas. "Every product gets its own picture; tap it for the real store photos."
2. Point at **"✓ Every reason checked against your own words"** and **What we heard** tags.
3. On a card: **"Based on what you said: 'she is always cold'"**. If a card shows **Reason edited**, open it:
   "The first model wrote something she never told us. A second model caught it and we removed it."
4. Tap ★ on "mystery novels", × on "gardening" → **Update ideas with these tags**. Ideas change; the tag counts update.
   Point at the filter/sort bar and the breadcrumb: "Like a shop: filter, sort by price, and Back always works."

## 1:30 Where to buy: honest prices (60 s)
5. **Compare prices** on a gardening idea: the best-price card first, then the **"Good price: 14% below the typical
   price across 5 stores today"** verdict. "Not price history. We don't have it, so we don't invent it."
6. Point at a **Resale / used** label, then tap **🔍 AI photo check** on the best price: "The AI looks at the store's
   photo and tells you if it's really the thing, and what to check before buying."
7. Type **Bodum French press** in the top search bar (or Compare prices → Popular): straight to prices, same rules:
   4 stores with the same item, the Depop listing labelled **Resale / used** and kept out of the best price, and other
   Bodum models kept apart as "another version". Point at the **filter sidebar** (price, condition, match). In
   **Similar products**: "The AI has a tool to search real stores. It checked these two, used the real price, and
   swapped out what stores don't sell." (Not Kindle/Stanley/AirPods: Google's free results rarely include
   the brand's own listing, so they land on alternatives.) Scroll to **Similar
   products**: "Cheaper, upgrade, other brand, different take. And if a search finds nothing, you land here instead of a
   dead end."

## 2:30 Evidence (15 s)
"I measure this. An independent gpt-4o judge found unsupported claims in 15% of reasons; after the fixes it's 8%.
The photo check said 'no' to 6 of 6 near misses, gloves asked as a tool set." (`docs/eval-results.md`)

## 2:45 Close: the gift list (15 s)
**Card note** on the compared card → Warm → **♡ Save with this gift**. Open **Gift list** in the top bar: the gift with
its real price and note, Mom's budget bar, tap **Bought**. "From 'who is it for' to 'what do I write in the card', and it
remembers who's done." (Clear the list before the fair so the badge starts at 0.)

## If something fails live
- No network → play `docs/fair/demo-backup.webm`.
- Quota message on prices → "Gift ideas still work; prices are on a free plan." Show the cached flow.
- Slow ideas (about 8–12 s, because of the extra check) → talk through the loading line: "it's checking every reason."

## What to cut if short on time
Skip step 4 (tag editing), the French press part of step 7 (open ✦ Similar on an idea card instead: no new search), and the
budget bar. The core is steps 1–3, 5, 6 and the eval line.
