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
  /** "close": the title contains most key words of the search; "similar": a related item. */
  match?: "close" | "similar";
  /** "resale": marketplace seller or a used / refurbished / open-box listing. */
  condition: "new" | "resale";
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
  fetchedAt: string;
  cached: boolean;
};
