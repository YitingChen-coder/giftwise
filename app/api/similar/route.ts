import { NextResponse } from "next/server";
import { z } from "zod";
import { findSimilar } from "@/lib/similar";
import { BUSY_MESSAGE, clientIp, crossSite, globalModelBudget, rateLimit } from "@/lib/rateLimit";

const Body = z.object({
  name: z.string().trim().min(2).max(160),
  maxPrice: z.number().min(5).max(2000),
  refPrice: z.number().positive().max(100000).optional(),
});

export async function POST(req: Request) {
  if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!rateLimit(`similar:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've asked for a lot of similar products this hour. Please try again a bit later." }, { status: 429 });
  }
  if (!globalModelBudget(10)) return NextResponse.json({ error: BUSY_MESSAGE }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    return NextResponse.json(await findSimilar(parsed.data));
  } catch (e) {
    console.error("similar failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Couldn't find similar products just now. Please try again." }, { status: 502 });
  }
}
