import { guard, labelOffers } from "./matchOffers";
import type { Offer, OffersResponse, PriceStats } from "./types";

type SerpShoppingResult = {
  title?: string;
  price?: string;
  extracted_price?: number;
  source?: string;
  link?: string;
  product_link?: string;
  thumbnail?: string;
  serpapi_thumbnail?: string;
  delivery?: string;
  rating?: number;
  reviews?: number;
  product_id?: string;
};

const CACHE_MS = 6 * 60 * 60 * 1000; // 6h: protects the free SerpApi quota
const MAX_LABELLED = 36; // listings the AI relevance check looks at (Google's order, main results first)
const MAX_SAME = 10; // same-item listings in the price comparison (one per store)
const MAX_MORE = 20; // other versions and alternatives to browse
const cache = new Map<string, { at: number; data: Omit<OffersResponse, "cached"> }>();

export async function findOffers(query: string, maxPrice: number, target = query): Promise<OffersResponse> {
  const key = `${query.toLowerCase()}|${target.toLowerCase()}|${maxPrice}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return { ...hit.data, cached: true };

  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) throw new Error("MISSING_SERPAPI_KEY");

  const url = new URL("https://serpapi.com/search.json");
  url.search = new URLSearchParams({ engine: "google_shopping_light", q: query, gl: "us", hl: "en", api_key: apiKey }).toString();

  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  const json = (await res.json()) as {
    error?: string;
    shopping_results?: SerpShoppingResult[];
    categorized_shopping_results?: { title?: string; shopping_results?: SerpShoppingResult[] }[];
  };
  if (json.error) {
    if (/run out of searches|plan/i.test(json.error)) throw new Error("SERPAPI_QUOTA");
    if (/hasn't returned any results/i.test(json.error)) {
      return save(key, { query, offers: [], overBudgetCount: 0, stats: null, hiddenCount: 0, labeledBy: "words", fetchedAt: new Date().toISOString() });
    }
    throw new Error("SERPAPI_ERROR");
  }

  // The same search also returns Google's related groups ("Women's fleece jackets", "Half-zip", "Deals"), about 25
  // more listings at no extra search cost. They come after the main results, keep their group name, and repeats are dropped.
  const rows: (SerpShoppingResult & { group?: string })[] = [
    ...(json.shopping_results ?? []),
    ...(json.categorized_shopping_results ?? []).flatMap((c) => (c.shopping_results ?? []).map((r) => ({ ...r, group: c.title?.slice(0, 60) }))),
  ];
  const seenRow = new Set<string>();
  const unique = rows.filter((r) => {
    const k = r.product_id || `${r.title}|${r.source}`;
    if (seenRow.has(k)) return false;
    seenRow.add(k);
    return true;
  });

  const all: Offer[] = unique
    .filter((r) => typeof r.extracted_price === "number" && r.extracted_price > 0 && r.title && r.source)
    .map((r) => ({
      title: r.title!,
      price: r.extracted_price!,
      priceText: r.price ?? `$${r.extracted_price!.toFixed(2)}`,
      source: r.source!,
      link: r.product_link || r.link || "",
      thumbnail: r.serpapi_thumbnail || r.thumbnail,
      delivery: typeof r.delivery === "string" ? r.delivery : undefined,
      rating: r.rating,
      reviews: r.reviews,
      // Word-rule tier, used when the AI check isn't available for this listing (same guards as the AI labels).
      tier: guard(target, r.title!, matchLevel(query, r.title!) === "close" ? "same" : "alternative") as Offer["tier"],
      condition: conditionOf(r.source!, r.title!),
      ...(r.group ? { group: r.group } : {}),
    }))
    .filter((o) => o.link.startsWith("https://"));

  // Relevance check on the first in-budget listings (Google's order). Irrelevant ones are hidden.
  // If the model call fails, fall back to the word-overlap rule already in each offer's tier.
  const candidates = all.filter((o) => o.price <= maxPrice).slice(0, MAX_LABELLED);
  const tiers = await labelOffers(target === query ? query : `${target} (search: ${query})`, candidates.map((o) => o.title));
  const hidden: OffersResponse["hidden"] = [];
  const inBudget: Offer[] = [];
  candidates.forEach((o, i) => {
    const t = tiers?.[i];
    if (t === "irrelevant") hidden.push({ title: o.title, source: o.source, priceText: o.priceText, link: o.link });
    else inBudget.push(t ? { ...o, tier: t } : o);
  });
  // When a store has several listings, keep its best-fitting, new listing.
  const ordered = [...inBudget].sort((a, b) => rank(a) - rank(b));

  // The price comparison (same item) takes one offer per retailer, so it actually spans stores. Other versions and
  // alternatives are for browsing: up to 3 per store, so a store with several styles can show more than one.
  const perStore = new Map<string, number>();
  const picked: Offer[] = [];
  let same = 0;
  let more = 0;
  for (const o of ordered) {
    // "eBay - some_seller" and "eBay" count as the same store.
    const s = o.source.split(" - ")[0].trim().toLowerCase();
    const isSame = o.tier === "same";
    const n = perStore.get(s) ?? 0;
    if (isSame ? n > 0 || same >= MAX_SAME : n >= 3 || more >= MAX_MORE) continue;
    perStore.set(s, n + 1);
    picked.push(o);
    if (isSame) same++;
    else more++;
  }
  // Unusually low: under 40% of the median of the other same-item, new listings (needs 3+ to judge). Likely a part,
  // a listing error, or a scam, so it is shown with a warning but can't be the best price or move the verdict.
  const comparable = picked.filter((o) => rank(o) === 0);
  if (comparable.length >= 3) {
    for (const o of comparable) {
      const others = priceStats(comparable.filter((x) => x !== o));
      if (others && o.price < others.median * 0.4) o.suspicious = true;
    }
  }
  // Comparable listings (same product, new) first, cheapest first; then resale, other versions, alternatives.
  // So the "best price" is never an accessory, a different product, or a used item.
  picked.sort((a, b) => rank(a) - rank(b) || a.price - b.price);

  return save(key, {
    query,
    offers: picked,
    overBudgetCount: all.filter((o) => o.price > maxPrice).length,
    stats: priceStats(picked.filter((o) => rank(o) === 0)),
    hiddenCount: hidden.length,
    hidden,
    labeledBy: tiers && tiers.every(Boolean) ? "ai" : "words",
    fetchedAt: new Date().toISOString(),
  });
}

function save(key: string, data: Omit<OffersResponse, "cached">): OffersResponse {
  // Don't cache empty results: Google sometimes returns nothing for a query that works a minute later.
  if (data.offers.length) cache.set(key, { at: Date.now(), data });
  return { ...data, cached: false };
}

const STOP = new Set(["the", "and", "for", "with", "set", "kit", "gift", "gifts", "new", "of", "a", "an", "in", "to", "by"]);
const words = (t: string) =>
  t
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w) && (w.length > 2 || /\d/.test(w)))
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));

/**
 * v1 similarity rule: a listing is a "close" match when its title contains at least
 * 60% of the search query's key words (model numbers included), otherwise "similar".
 * E.g. query "insulated gardening gloves": "Women's Insulated Gardening Gloves" is close,
 * "Garden Kneeler Pad" is similar. It is a word check, not product identity (see the v2 plan).
 */
export function matchLevel(query: string, title: string): "close" | "similar" {
  const q = [...new Set(words(query))];
  if (!q.length) return "similar";
  const t = new Set(words(title));
  const hit = q.filter((w) => t.has(w)).length;
  return hit / q.length >= 0.6 ? "close" : "similar";
}

/** 0 = comparable (same product, new), 1 = same but resale, 2 = other version, 3 = alternative. */
function rank(o: Offer): number {
  if (o.tier === "same") return o.condition === "resale" || o.suspicious ? 1 : 0;
  return o.tier === "line" ? 2 : 3;
}

// Marketplaces where listings are mostly individual or resale sellers.
// Unclaimed Baggage resells lost luggage; FlexShopper is lease-to-own; PayMore buys and resells electronics.
const RESALE_STORES = /^(mercari|poshmark|depop|thredup|offerup|swappa|back market|backmarket|facebook marketplace|unclaimed baggage|flexshopper|paymore|gazelle|decluttr|whatnot|etsy - .*vintage)/i;
// "used" only as a condition ("Used - Good", "(Used)"), not "used to / used for".
const RESALE_TITLE = /\b(used(?!\s+(to|for|in|with|by|as)\b)|pre-?owned|refurbished|renewed|open[- ]box|like[- ]new|second[- ]hand)\b/i;

/**
 * Resale when the store is a resale marketplace, the seller is an individual on eBay
 * ("eBay - some_seller"), or the title says it is used / refurbished / open box.
 */
export function conditionOf(source: string, title: string): "new" | "resale" {
  const s = source.trim();
  if (RESALE_STORES.test(s)) return "resale";
  if (/^ebay\s*-\s*\S/i.test(s)) return "resale";
  if (RESALE_TITLE.test(title)) return "resale";
  return "new";
}

function priceStats(list: Offer[]): PriceStats | null {
  if (!list.length) return null;
  const p = list.map((o) => o.price).sort((a, b) => a - b);
  const mid = Math.floor(p.length / 2);
  const median = p.length % 2 ? p[mid] : (p[mid - 1] + p[mid]) / 2;
  return { count: p.length, low: p[0], median: Math.round(median * 100) / 100, high: p[p.length - 1] };
}
