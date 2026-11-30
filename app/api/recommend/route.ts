import { NextResponse } from "next/server";
import { z } from "zod";
import { recommendGifts } from "@/lib/recommend";
import { BUSY_MESSAGE, clientIp, crossSite, globalModelBudget, rateLimit } from "@/lib/rateLimit";

const Body = z.object({
  prefs: z.object({
    recipient: z.string().trim().min(1).max(80).regex(/\p{L}{2,}/u, "Who is it for? Use words, like “my sister”."),
    budget: z.number().min(5).max(2000),
    interests: z.string().trim().min(3).max(600),
    occasion: z.string().trim().max(60).optional(),
  }),
  previous: z
    .array(z.object({ name: z.string().max(200), why: z.string().max(600), estPrice: z.number(), searchQuery: z.string().max(120) }))
    .max(20)
    .optional(),
  refinement: z.string().trim().max(300).optional(),
  more: z.boolean().optional(),
  profile: z
    .object({
      facts: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(40),
            kind: z.enum(["interest", "constraint", "trait"]),
            quote: z.string().trim().max(200),
            starred: z.boolean().optional(),
          }),
        )
        .max(12),
      removed: z.array(z.string().trim().max(40)).max(12),
    })
    .optional(),
});

export async function POST(req: Request) {
  if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!rateLimit(`rec:${clientIp(req)}`, 15, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've asked for a lot of ideas this hour. Please try again a bit later." }, { status: 429 });
  }
  if (!globalModelBudget(3)) return NextResponse.json({ error: BUSY_MESSAGE }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in who it's for, a budget between $5 and $2,000, and a few details about them." }, { status: 400 });
  }
  try {
    const { prefs, previous, refinement, profile, more } = parsed.data;
    const result = await recommendGifts(prefs, previous, refinement, profile, more);
    if (!result.ideas.length) {
      return NextResponse.json({ error: "We couldn't find ideas that fit that budget. Try a higher budget or different details." }, { status: 422 });
    }
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    console.error("recommend failed:", msg);
    if (msg === "MISSING_OPENAI_KEY") {
      return NextResponse.json({ error: "GiftWise isn't connected to its AI service yet." }, { status: 503 });
    }
    return NextResponse.json({ error: "Something went wrong while thinking up ideas. Please try again." }, { status: 502 });
  }
}
