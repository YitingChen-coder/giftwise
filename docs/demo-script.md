# Project fair demo (about 3 minutes)

**Setup:** laptop on https://giftwise-fawn.vercel.app, window about 1280 px wide. Run each flow once in the morning so
offers are cached (6 h) and SerpApi quota isn't spent live. A phone is handy to show the mobile layout.

## Morning of the fair (10 min)
- [ ] Open https://giftwise-fawn.vercel.app in a clean browser window, about 1280 px wide; zoom 110% for the room.
- [ ] Run the demo once end to end (Mom · $50 · gardening/mystery/cold → Compare on 1–2 ideas → Kindle). This warms the
      price cache and confirms OpenAI and SerpApi both answer.
- [ ] Then open the Gift list and **Clear list**, so the badge starts at 0.
- [ ] Have `docs/fair/demo-backup.webm` open in another tab (78 s, recorded on the live site on Nov 28). If Wi-Fi fails,
      play it and narrate the same script.
- [ ] Print or show `docs/fair/giftwise-qr.png` so visitors can try it on their phones.
- [ ] Check SerpApi searches left this month (dashboard). Under ~15 → skip the Kindle step live.

## 0:00 The problem (15 s)
"Holiday shoppers ask two things: *what should I buy?* and *where should I buy it?* AI gift lists sound great but
make things up. GiftWise's focus is AI you can check."

## 0:15 Find a gift: grounded ideas (75 s)
1. Help me find a gift → Mom · $50 · "She likes gardening and mystery novels, and she is always cold." → Find gift ideas.
2. Point at **"✓ Every reason checked against your own words"** and **What we heard** tags.
3. On a card: **"Based on what you said: 'she is always cold'"**. If a card shows **Reason edited**, open it:
   "The first model wrote something she never told us. A second model caught it and we removed it."
4. Tap ★ on "mystery novels", × on "gardening" → **Update ideas with these tags**. Ideas change; the tag counts update.

## 1:30 Where to buy: honest prices (60 s)
5. **Compare prices** on a gardening idea: the best-price card first, then the **"Good price: 14% below the typical
   price across 5 stores today"** verdict. "Not price history. We don't have it, so we don't invent it."
6. Point at a **Resale / used** label and **Worth a look instead**: "Only the same product, new, can be the best price."
7. Switch to **I know what I want** → tap "Kindle Paperwhite": straight to prices, same rules.

## 2:30 Evidence (20 s)
"I measure this. An independent gpt-4o judge found unsupported claims in 15% of reasons. After the fixes the eval
pointed to, it's 8%. Interests are never dropped on refine, and 86% of 'same product' listings are judged correct."
(`docs/eval-results.md`)

## 2:45 Close: the gift list (15 s)
"Card note" on the compared card → Warm → **♡ Save with this gift**. Open **Gift list** in the top bar: the gift with
its real price and note, Mom's budget bar, tap **Bought**. "From 'who is it for' to 'what do I write in the card', and it
remembers who's done." (Clear the list before the fair so the badge starts at 0.)

## If something fails live
- No network → play `docs/fair/demo-backup.webm`.
- Quota message on prices → "Gift ideas still work; prices are on a free plan." Show the cached flow.
- Slow ideas (about 8–12 s, because of the extra check) → talk through the loading line: "it's checking every reason."

## What to cut if short on time
Skip step 4 (tag editing), step 7 (Kindle), and the budget bar. The core is steps 1–3, 5 and the eval line.
