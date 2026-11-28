// Simple in-memory fixed-window limiter. Per serverless instance only,
// which is enough to stop casual abuse of a free-tier class project.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  // For local evals only: never honoured in production builds.
  if (process.env.NODE_ENV !== "production" && process.env.RATE_LIMIT_OFF === "1") return true;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/**
 * Global ceiling on model-backed requests per server instance, across all IPs. Per-IP limits stop
 * one person; this caps total spend if many IPs (or a spoofed header) hammer the API at once.
 */
export function globalModelBudget(): boolean {
  return rateLimit("global:model", Number(process.env.GLOBAL_MODEL_CALLS_PER_HOUR) || 300, 60 * 60 * 1000);
}

export const BUSY_MESSAGE = "GiftWise is very busy right now. Please try again in a few minutes.";
