import { NextResponse } from "next/server";
import { z } from "zod";
import { LinkError, resolveLink } from "@/lib/productLink";
import { clientIp, crossSite, rateLimit } from "@/lib/rateLimit";

const Body = z.object({ url: z.string().trim().min(4).max(2000) });

/** "Paste a product link": which product is it, and what does the pasted store charge? */
export async function POST(req: Request) {
  if (crossSite(req)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  if (!rateLimit(`link:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've pasted a lot of links this hour. Please try again a bit later." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid link." }, { status: 400 });
  try {
    return NextResponse.json(await resolveLink(parsed.data.url));
  } catch (e) {
    if (e instanceof LinkError) return NextResponse.json({ error: e.message }, { status: 422 });
    console.error("link failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Couldn't read that link. Try typing the product name instead." }, { status: 502 });
  }
}
