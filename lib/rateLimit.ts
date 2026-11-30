// Simple in-memory fixed-window limiter. Per serverless instance only,
// which is enough to stop casual abuse of a free-tier class project.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, cost = 1): boolean {
  // For local evals only: never honoured in production builds.
  if (process.env.NODE_ENV !== "production" && process.env.RATE_LIMIT_OFF === "1") return true;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.resetAt) {
    if (cost > limit) return false;
    buckets.set(key, { count: cost, resetAt: now + windowMs });
    return true;
  }
  if (b.count + cost > limit) return false;
  b.count += cost;
  return true;
}

/** On Vercel, x-vercel-forwarded-for and x-real-ip are set by the platform and can't be spoofed by the client. */
export function clientIp(req: Request): string {
  const h = req.headers;
  const first = (v: string | null) => v?.split(",")[0]?.trim();
  return first(h.get("x-vercel-forwarded-for")) || first(h.get("x-real-ip")) || first(h.get("x-forwarded-for")) || "unknown";
}

/**
 * Refuses calls made from another website's page (a browser always sends Origin on a cross-site POST).
 * Requests with no Origin (curl, our eval scripts) still pass and are covered by the rate limits.
 */
export function crossSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return true;
  }
}

/**
 * Global ceiling on model calls per server instance, across all IPs. Per-IP limits stop one person; this caps
 * total spend if many IPs hammer the API at once. `calls` is the most model calls the request can make
 * (e.g. similar: up to 4 rounds + 2 listing checks), so the cap counts real calls, not requests.
 */
export function globalModelBudget(calls = 1): boolean {
  return rateLimit("global:model", Number(process.env.GLOBAL_MODEL_CALLS_PER_HOUR) || 900, 60 * 60 * 1000, calls);
}

export const BUSY_MESSAGE = "GiftWise is very busy right now. Please try again in a few minutes.";
