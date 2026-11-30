# GiftWise v2: retest guide (same 3 testers)

Goal: see whether v2 fixed where each person got stuck in v1. Don't help. Write down where they get stuck.

## Setup (1 min)
Open https://giftwise-fawn.vercel.app on *their* device. Say: "I'm testing my app, not you. Please think out loud. I won't help."

## Message to send them (copy and paste)
> Hi! Thanks again for testing GiftWise last time. I rebuilt it based on what you said. Could you give me 15 minutes
> before Nov 30 to try the new version? Same as before: you use it, think out loud, and I don't help.

## Two tasks (read exactly this)
1. **No idea yet:** "Think of someone you need a gift for but have no idea what to get. Use the site until you find something you'd actually buy, and decide where to buy it."
2. **Already decided:** "Now think of a specific product you already plan to buy for someone. Use the site to find where to buy it."

Stop each task when they've chosen, or after 5 minutes.

## The 3 questions from the v2 plan (answer yes/no from what you saw)
- Could someone with no idea yet reach a gift they'd buy, **without help**?
- Could someone who knows the product reach a price comparison **in one step**?
- Did each tester **notice and use the price comparison** on their own?

## Follow-up (after both tasks)
1. Was there a moment you weren't sure what to do?
2. Did you notice "Based on what you said" or "What we heard"? Did it change how much you trusted the ideas?
3. Did the "good price" line help you decide?
4. Did you notice ♡ Save or the Gift list? Would you come back to it while shopping?
5. What's the one thing you'd change?

## Notes template (one per person)

**Tester:** T1 / T2 / T3 · **Device:** phone / laptop · **Date:**

| Step | What they did | Quote | Stuck? |
| --- | --- | --- | --- |
| Choosing a way in (find / know) | | | |
| Quiz / theme / form | | | |
| Reading ideas, tags, evidence | | | |
| Show more / refine / edit tags | | | |
| Compare prices, best price, verdict | | | |
| I know what I want | | | |
| Card note | | | |
| Gift list: save, open, mark bought | | | |

Completed task 1? yes / partly / no · task 2? yes / partly / no · Time: __ / __ min

---

## Results
Retest on the live site, Nov 29, with the same three testers. Overall: all three said the problems they hit in v1
are basically fixed.

| Tester | v1: stuck on | v2: what happened | Still stuck? |
| --- | --- | --- | --- |
| 1 | Wanted more variety and inspiration | Basically fixed (category tags, Show more, quiz and themes) | No; wanted even more inspiration (below) |
| 2 | Price comparison not obvious | Basically fixed (best-price card, table, verdict) | No |
| 3 | Wanted to browse first; wanted a focused path when decided | Basically fixed; liked the two ways in | No |

**New problems they raised (as a group):**
1. The two ways in are good, but the layout felt rough next to Amazon and other shops.
2. The first idea's picture "doesn't look real, like it was picked at random" (the same 🎨 on a recipe book and a plant kit).
3. Not user-friendly enough: no Back button, no sense of where you are.
4. Could use more inspiration and features.
5. Bug seen: typing "46" as the recipient gave "Your 46".

All five changed the same day: `docs/v2-changes.md` §2d (header search and category bar, a per-product picture,
← Back with breadcrumbs and a working browser Back, filter and sort, more gift guides, recipient check). Not
changed on purpose: real store photos still load on tap, not up front, to keep the free SerpApi plan enough for
the fair.

**Written feedback, Nov 30 (after the polish pass).** Liked: prices come with feedback on how representative they
are. Stuck: (1) a first-time visitor sees too much at once and may not know what to do at each stage; (2) unclear
which pills are static and which are buttons; (3) the "For Mom / For Dad" links in the top bar only prefilled the same
form, where shoppers expect a new page. Changed the same day: `docs/v2-changes.md` §2e (landing page, one stage per
screen with a step bar, shortcuts removed, a pill-vs-button rule).

**Feedback, Nov 30 (later).** (1) Learn from Amazon's filter sidebar: price range, type. (2) "Find a gift" is only a
form; add inspiration by person with prices. (3) Default background most of the year, a Christmas feel when
Christmas is next. Changed the same day: `docs/v2-changes.md` §2f.
