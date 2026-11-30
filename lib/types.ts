export type Preferences = {
  recipient: string;
  budget: number;
  interests: string;
  occasion?: string;
};

export const CATEGORIES = ["practical", "personal", "experience", "hobby", "treat"] as const;
export type Category = (typeof CATEGORIES)[number];

export type GiftIdea = {
  name: string;
  why: string;
  estPrice: number;
  searchQuery: string;
  category?: Category;
  /** Labels of the profile facts this idea uses. */
  covers?: string[];
  /** Exact phrases from the shopper's own words that support the reason (checked on the server). */
  evidence?: string[];
  /** Claims the grounding check removed from the reason, because the shopper never said them. */
  removedClaims?: string[];
  /** Set when the idea came from "Similar" on another idea: that idea's name and the angle (cheaper, upgrade…). */
  similarTo?: { name: string; angle: string };
  /** One emoji the model picked to picture this product (until a real store photo is loaded). */
  icon?: string;
};

/** One thing the shopper told us about the recipient, shown as an editable tag. */
export type ProfileFact = {
  label: string;
  kind: "interest" | "constraint" | "trait";
  /** The shopper's own words this fact comes from. */
  quote: string;
  /** Starred: at least one idea must use it. */
  starred?: boolean;
};

export type Profile = {
  facts: ProfileFact[];
  /** Labels the shopper removed; the model must not use them. */
  removed: string[];
};

export type RecommendResponse = {
  ideas: GiftIdea[];
  profile: Profile;
  removedOverBudget: number;
  grounding: { checked: boolean; fixed: number };
  coverage: { interests: number; missing: string[]; retried: boolean };
};

export type Offer = {
  title: string;
  price: number;
  priceText: string;
  source: string;
  link: string;
  thumbnail?: string;
  rating?: number;
  reviews?: number;
  delivery?: string;
  /**
   * How the listing relates to the idea. same: it is the thing; line: another version of it
   * (generation, size, bundle); alternative: a different product that could replace it.
   * Only "same" (and new) listings can be the best price. Irrelevant listings are hidden.
   */
  tier: "same" | "line" | "alternative";
  /** "resale": marketplace seller or a used / refurbished / open-box listing. */
  condition: "new" | "resale";
  /** Far below what the other stores charge for the same item (likely a part, a listing error, or a scam): never the best price. */
  suspicious?: boolean;
  /** Google's style group for listings that came from a related group ("Women's fleece jackets", "Deals"). */
  group?: string;
};

/** Price context from the comparable listings found right now (close match, new). Not price history. */
export type PriceStats = {
  count: number;
  low: number;
  median: number;
  high: number;
};

export type OffersResponse = {
  query: string;
  offers: Offer[];
  overBudgetCount: number;
  stats: PriceStats | null;
  /** Listings hidden because they didn't fit the idea (accessories, unrelated items). */
  hiddenCount: number;
  /** The hidden listings themselves, so shoppers can check what was filtered out. */
  hidden?: { title: string; source: string; priceText: string; link: string }[];
  /** "ai": tiers come from the relevance check; "words": fallback word-overlap rule. */
  labeledBy: "ai" | "words";
  fetchedAt: string;
  cached: boolean;
};
