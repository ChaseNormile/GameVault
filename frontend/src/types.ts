export type Game = {
  id: number;
  name: string;
  platforms: string[];
  genres: string[];
  coverUrl: string | null;
  firstReleaseDate: number | null;
  summary: string | null;
};

export type Entry = {
  id: number;
  externalId: number | null;
  title: string;
  coverUrl: string | null;
  genres: string[];
  platform: string;
  edition: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export const completions = ['NOT_STARTED', 'PLAYING', 'COMPLETED', 'ABANDONED'] as const;
export const formats = ['PHYSICAL', 'DIGITAL'] as const;
export const conditions = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR', 'NOT_APPLICABLE'] as const;
export const completeness = ['LOOSE', 'COMPLETE_IN_BOX', 'SEALED', 'NOT_APPLICABLE'] as const;
export const priorities = ['LOW', 'NORMAL', 'HIGH'] as const;

export type Copy = {
  entry: Entry;
  format: typeof formats[number];
  condition: typeof conditions[number];
  completeness: typeof completeness[number];
  completion: typeof completions[number];
  purchasePrice: number | null;
  purchaseDate: string | null;
  marketValue: number | null;
  priceSource: string | null;
  rating: number | null;
};

export type Wish = { entry: Entry; targetPrice: number | null; priority: typeof priorities[number] };
export type PageResult<T> = { items: T[]; page: number; pages: number; total: number };
export type Snapshot = { recordedAt: string; marketValue: number; invested: number; valuedCount: number; demoCount: number };
export type Price = { recordedAt: string; marketValue: number | null; priceSource: string | null };
export type Dashboard = {
  owned: number; valued: number; withPurchasePrice: number; comparable: number; demoCount: number;
  marketValue: number; invested: number; gain: number | null; percentage: number | null;
  mostValuable: Copy | null; recentlyAdded: Copy[]; playing: Copy[];
  platforms: Record<string, number>; genres: Record<string, number>; completion: Record<string, number>;
  history: Snapshot[];
};
export type Profile = { email: string };
