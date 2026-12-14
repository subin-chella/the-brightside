export type CategoryId =
  | 'all'
  | 'environment'
  | 'science'
  | 'innovation'
  | 'community'
  | 'culture'
  | 'world';

export interface Article {
  id: string;
  slug: string;
  category: Exclude<CategoryId, 'all'>;
  kicker: string;
  headline: string;
  standfirst: string;
  dateline: string;
  author: string;
  sourceName: string;
  sourceUrl: string;
  publishedIso: string;
  readTimeMinutes: number;
  imageUrl: string;
  imageCaption: string;
  imageCredit: string;
  body: string[];
}

export interface NewsFeedResponse {
  fetchedAt: string;
  nextRefreshAt: string;
  refreshIntervalMinutes: number;
  totalCount: number;
  activeSources: string[];
  articles: Article[];
  cached?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}
