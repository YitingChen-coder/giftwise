export type Preferences = {
  recipient: string;
  budget: number;
  interests: string;
  occasion?: string;
};

export type GiftIdea = {
  name: string;
  why: string;
  estPrice: number;
  searchQuery: string;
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
