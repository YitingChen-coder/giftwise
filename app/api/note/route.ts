import { NextResponse } from "next/server";
import { z } from "zod";
import { writeNotes } from "@/lib/note";
import { BUSY_MESSAGE, clientIp, crossSite, globalModelBudget, rateLimit } from "@/lib/rateLimit";

const Body = z.object({
  recipient: z.string().trim().min(1).max(80),
  gift: z.string().trim().min(2).max(200),
  occasion: z.string().trim().max(60).optional(),
  facts: z.array(z.string().trim().max(60)).max(12),
});

export async function POST(req: Request) {
  if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!rateLimit(`note:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've written a lot of notes this hour. Please try again a bit later." }, { status: 429 });
  }
  if (!globalModelBudget()) return NextResponse.json({ error: BUSY_MESSAGE }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    return NextResponse.json(await writeNotes(parsed.data));
  } catch (e) {
    console.error("note failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Couldn't write a note just now. Please try again." }, { status: 502 });
  }
}
