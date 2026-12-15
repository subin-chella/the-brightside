export type ThemeMode = 'light' | 'dark';

export type CategoryId = string;

export interface TopicMeta {
  id: string;
  label: string;
  type?: 'people' | 'topic';
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  type?: 'people' | 'topic';
}

export interface Article {
  id: string;
  slug: string;
  category: string;
  matchedPerson?: string;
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
  maxArticles: number;
  maxAgeDays?: number;
  totalCount: number;
  readerProfile: string;
  topics: TopicMeta[];
  people: string[];
  activeSources: string[];
  articles: Article[];
  cached?: boolean;
}

export interface RefreshNotice {
  type: 'updated' | 'current' | 'error';
  message: string;
}

export type ArticleContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] };

export interface FullArticleResponse {
  ok: boolean;
  reason?: string;
  resolvedUrl?: string;
  title?: string;
  byline?: string;
  siteName?: string;
  excerpt?: string;
  imageUrl?: string | null;
  readTimeMinutes?: number;
  wordCount?: number;
  blocks: ArticleContentBlock[];
  paragraphs: string[];
  cached?: boolean;
}
