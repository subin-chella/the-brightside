import { Article, CategoryMeta } from '../types';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'all', label: 'Front Page' },
  { id: 'environment', label: 'Environment' },
  { id: 'science', label: 'Science & Health' },
  { id: 'innovation', label: 'Innovation' },
  { id: 'community', label: 'Community' },
  { id: 'culture', label: 'Culture & Arts' },
  { id: 'world', label: 'World' },
];

export const CATEGORY_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label])
);

export const DAILY_WISDOM = {
  quote:
    '“Optimism is not the denial of difficulty; it is the discipline of noticing where solutions are already taking root.”',
  attribution: 'The Brightside Editorial Desk',
};

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// Graceful offline fallback stories if live RSS is temporarily unreachable
export const FALLBACK_ARTICLES: Article[] = [
  {
    id: 'solar-microgrids-rural-villages-fallback',
    slug: 'solar-microgrids-rural-villages-fallback',
    category: 'innovation',
    kicker: 'Innovation & Tech · The Brightside Archive',
    headline: 'Community Solar Microgrids Turn Rural Farming Clusters Into Net-Positive Clean Energy Exporters',
    standfirst:
      'Led by local energy cooperatives, farming hamlets now power their own irrigation pumps and earn collective revenue by feeding surplus clean electricity back to the regional grid.',
    dateline: 'GLOBAL',
    author: 'The Brightside Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://www.goodnewsnetwork.org/',
    publishedIso: new Date().toISOString(),
    readTimeMinutes: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Community-managed solar arrays supplying uninterrupted daytime clean power.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'Across rural farming belts, neatly angled rooftop solar arrays are quietly replacing diesel generators and unreliable midnight power shifts. Through community-owned microgrids tied to bi-directional smart meters, smallholders now power cold-storage units and drip irrigation lines cleanly.',
      'During peak afternoon sunshine, surplus megawatts flow seamlessly into regional substations, returning steady cooperative dividends to participating households while cutting thousands of tonnes of annual carbon emissions.',
    ],
  },
];
