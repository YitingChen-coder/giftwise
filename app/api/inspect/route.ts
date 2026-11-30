import { NextResponse } from "next/server";
import { z } from "zod";
import { allowedImage, inspectListing } from "@/lib/inspect";
import { BUSY_MESSAGE, clientIp, crossSite, globalModelBudget, rateLimit } from "@/lib/rateLimit";

const Body = z.object({
  image: z.string().trim().url().max(2000).refine(allowedImage, "image host not allowed"),
  title: z.string().trim().min(1).max(200),
  idea: z.string().trim().min(2).max(160),
});

export async function POST(req: Request) {
  if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!rateLimit(`inspect:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've checked a lot of photos this hour. Please try again a bit later." }, { status: 429 });
  }
  if (!globalModelBudget()) return NextResponse.json({ error: BUSY_MESSAGE }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    return NextResponse.json(await inspectListing(parsed.data));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("inspect failed:", msg);
    const photo = /^image|not an image|too large|fetch failed|aborted|timeout/i.test(msg);
    return NextResponse.json(
      { error: photo ? "We couldn't load this photo for a check. Try another listing." : "Couldn't check this photo just now. Please try again." },
      { status: 502 },
    );
  }
}
