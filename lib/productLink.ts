/**
 * "Paste a product link": turn a store link (Amazon, Walmart, Target, Best Buy…) into the product to compare.
 *
 * - Amazon links with an ASIN: one SerpApi Amazon lookup gives the exact title, Amazon's price and photo.
 * - amzn.to / a.co short links: we read the redirect target once (those two hosts only), then parse that.
 * - Other stores: the product name is read from the link itself ("/ip/Bodum-Chambord-French-Press/123"), no fetch.
 * We never fetch arbitrary pages, so a pasted link can't make the server request internal or unknown hosts.
 */
export type LinkProduct = {
  /** Short product name: shown, and what listings are matched against (size included). */
  name: string;
  /** What we type into the store search: the name without sizes and counts, which narrow Google's results too much. */
  query: string;
  /** Full title when the store gave one (Amazon lookup). */
  title?: string;
  store: string;
  /** The price on the pasted store, when we could read it. */
  price?: number;
  priceText?: string;
  thumbnail?: string;
  url: string;
};

const STORES: [RegExp, string][] = [
  [/(^|\.)amazon\.com$/, "Amazon"],
  [/(^|\.)walmart\.com$/, "Walmart"],
  [/(^|\.)target\.com$/, "Target"],
  [/(^|\.)bestbuy\.com$/, "Best Buy"],
  [/(^|\.)homedepot\.com$/, "The Home Depot"],
  [/(^|\.)lowes\.com$/, "Lowe's"],
  [/(^|\.)costco\.com$/, "Costco"],
  [/(^|\.)macys\.com$/, "Macy's"],
  [/(^|\.)kohls\.com$/, "Kohl's"],
  [/(^|\.)nordstrom\.com$/, "Nordstrom"],
  [/(^|\.)ebay\.com$/, "eBay"],
  [/(^|\.)etsy\.com$/, "Etsy"],
  [/(^|\.)wayfair\.com$/, "Wayfair"],
  [/(^|\.)crateandbarrel\.com$/, "Crate & Barrel"],
  [/(^|\.)williams-sonoma\.com$/, "Williams Sonoma"],
  [/(^|\.)rei\.com$/, "REI"],
];
const SHORT = new Set(["amzn.to", "a.co", "amzn.com"]);

export { looksLikeLink } from "./linkCheck";

export class LinkError extends Error {}

function storeOf(host: string): string {
  const known = STORES.find(([re]) => re.test(host));
  if (known) return known[1];
  const label = host.replace(/^www\./, "").split(".").slice(-2, -1)[0] ?? host;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const ASIN = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/asin|o\/asin)\/([A-Z0-9]{10})(?:[/?]|$)/i;

/** The most product-like piece of the path: the longest segment with several words ("Bodum-Chambord-French-Press"). */
export function nameFromPath(pathname: string): string | null {
  const segs = pathname
    .split("/")
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    })
    .map((s) => s.replace(/\.(html?|aspx?|php|p)$/i, ""))
    .filter((s) => /[a-z]/i.test(s) && /[-_+ ]/.test(s));
  // Words and short numbers ("Pro 2", "3 Piece"); drops IDs like "B00008XEWF" or "17188457".
  const words = (s: string) => s.split(/[-_+ ]+/).filter((w) => (/[a-z]/i.test(w) || /^\d{1,3}$/.test(w)) && !/^[a-z0-9]{10,}$/i.test(w) && !/=/.test(w));
  const product = (ws: string[]) => ws.filter((w) => /[a-z]/i.test(w)).length;
  const best = segs.map(words).sort((a, b) => product(b) - product(a))[0];
  if (!best || product(best) < 2) return null;
  return best.slice(0, 10).join(" ");
}

/** A short searchable name from a long store title: the part before the first comma / dash / pipe, at most 10 words. */
export function shortName(title: string): string {
  // Parentheses confuse the store search ("Echo Dot (5th gen)" returned in-wall speakers), so keep only their words.
  const head = title.split(/,| - | \| | – /)[0].replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
  return head.split(/\s+/).slice(0, 10).join(" ");
}

/** "BODUM 3 Cup Chambord French Press, 1 EA" -> "BODUM Chambord French Press" for the store search. */
export const searchQueryOf = (name: string) =>
  name
    .replace(/\b\d+(\.\d+)?[- ]?(cups?|oz|ounces?|fl oz|ml|l|liters?|litres?|pack|pk|pcs|pieces?|piece|count|ct|ea|qt|quarts?|inch|in)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim() || name;

const amazonCache = new Map<string, { at: number; data: LinkProduct }>();

async function amazonLookup(asin: string, url: string): Promise<LinkProduct | null> {
  const hit = amazonCache.get(asin);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.data;
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) return null;
  const u = new URL("https://serpapi.com/search.json");
  u.search = new URLSearchParams({ engine: "amazon_product", asin, amazon_domain: "amazon.com", api_key: apiKey }).toString();
  try {
    const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    const j = (await res.json()) as {
      error?: string;
      product_results?: { title?: string; price?: string; extracted_price?: number; thumbnail?: string; brand?: string };
    };
    const p = j.product_results;
    if (!p?.title) return null;
    // Amazon titles sometimes leave out the brand ("3 Cup Chambord French Press"); the store search needs it.
    const brand = (p.brand ?? "").replace(/^(brand:|visit the)\s*/i, "").replace(/\s*store$/i, "").trim();
    const short = shortName(p.title);
    const data: LinkProduct = {
      query: "",
      name: brand && brand.length < 40 && !short.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${short}` : short,
      title: p.title.slice(0, 300),
      store: "Amazon",
      price: typeof p.extracted_price === "number" && p.extracted_price > 0 ? p.extracted_price : undefined,
      priceText: p.price,
      thumbnail: p.thumbnail?.startsWith("https://") ? p.thumbnail : undefined,
      url,
    };
    data.query = searchQueryOf(data.name);
    amazonCache.set(asin, { at: Date.now(), data });
    return data;
  } catch {
    return null;
  }
}

/** Follows one redirect of an Amazon short link (amzn.to, a.co), without fetching the page itself. */
async function expandShort(url: URL): Promise<URL> {
  const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(6000) });
  const loc = res.headers.get("location");
  if (!loc) throw new LinkError("That short link didn't lead to a product.");
  return new URL(loc, url);
}

export async function resolveLink(raw: string): Promise<LinkProduct> {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    throw new LinkError("That doesn't look like a link.");
  }
  if (!/^https?:$/.test(url.protocol)) throw new LinkError("That doesn't look like a link.");
  if (SHORT.has(url.hostname.toLowerCase())) url = await expandShort(url);

  const host = url.hostname.toLowerCase();
  // Store links have a domain name: refuse IP addresses, localhost and single-word hosts outright.
  if (/^[\d.]+$|^\[|^localhost$/.test(host) || !host.includes(".")) throw new LinkError("That doesn't look like a store link.");
  const store = storeOf(host);
  const clean = `${url.origin}${url.pathname}`;
  const asin = /amazon\.com$/.test(host) ? url.pathname.match(ASIN)?.[1]?.toUpperCase() : undefined;
  const fromPath = nameFromPath(url.pathname);

  if (asin) {
    const found = await amazonLookup(asin, `https://www.amazon.com/dp/${asin}`);
    if (found) return found;
  }
  if (fromPath) return { name: fromPath, query: searchQueryOf(fromPath), store, url: clean };
  throw new LinkError(
    asin
      ? "We couldn't read that Amazon product right now. Try typing its name instead."
      : `We couldn't tell the product from this ${store} link. Try typing its name instead.`,
  );
}
