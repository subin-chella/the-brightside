import rawNewsConfig from '../../news.config.json';
import { Article, CategoryMeta, TopicMeta } from '../types';

interface RawTopicConfig {
  id: string;
  label: string;
  enabled?: boolean;
  type?: string;
  maxArticles?: number;
}

interface RawNewsConfig {
  maxArticles?: number;
  maxAgeDays?: number;
  refreshIntervalMinutes?: number;
  readerProfile?: string;
  people?: string[];
  topics?: RawTopicConfig[];
}

const config = rawNewsConfig as RawNewsConfig;

export const DEFAULT_MAX_ARTICLES: number =
  typeof config.maxArticles === 'number' && config.maxArticles > 0
    ? config.maxArticles
    : 30;

export const DEFAULT_MAX_AGE_DAYS: number =
  typeof config.maxAgeDays === 'number' && config.maxAgeDays > 0
    ? config.maxAgeDays
    : 7;

export const MS_PER_DAY = 86_400_000;

export function isWithinMaxAge(publishedIso: string, maxAgeDays: number): boolean {
  if (!publishedIso) return false;
  const publishedMs = Date.parse(publishedIso);
  if (Number.isNaN(publishedMs)) return false;
  const cutoffMs = Math.max(1, maxAgeDays) * MS_PER_DAY;
  return Date.now() - publishedMs <= cutoffMs;
}

export const DEFAULT_REFRESH_INTERVAL_MINUTES: number =
  typeof config.refreshIntervalMinutes === 'number' && config.refreshIntervalMinutes > 0
    ? config.refreshIntervalMinutes
    : 30;

export const DEFAULT_READER_PROFILE: string =
  config.readerProfile?.trim() || 'Software Engineer';

export const DEFAULT_PEOPLE: string[] = Array.isArray(config.people)
  ? config.people.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
  : [];

export const DEFAULT_TOPICS: TopicMeta[] = Array.isArray(config.topics)
  ? config.topics
      .filter((t) => t && t.enabled !== false && Boolean(t.id) && Boolean(t.label))
      .map((t) => ({
        id: t.id,
        label: t.label,
        type: t.type === 'people' ? 'people' : 'topic',
      }))
  : [];

export function buildCategories(topics: TopicMeta[]): CategoryMeta[] {
  return [{ id: 'all', label: 'Front Page' }, ...topics];
}

export function buildCategoryMap(topics: TopicMeta[]): Record<string, string> {
  return Object.fromEntries(buildCategories(topics).map((c) => [c.id, c.label]));
}

export const DAILY_WISDOM = {
  quote:
    '“Great engineering and constructive leadership share the same habit: tuning out the noise to focus on what is actually being built, improved, and solved.”',
  attribution: 'The Brightside Editorial Desk',
};

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const diffMs = nowMs - new Date(iso).getTime();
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

// Graceful offline fallback stories — used ONLY if /api/news is completely unreachable
export const FALLBACK_ARTICLES: Article[] = [
  {
    id: 'open-weights-coding-models-efficiency-fallback',
    slug: 'open-weights-coding-models-efficiency-fallback',
    category: 'ai',
    kicker: 'Artificial Intelligence · The Brightside Archive',
    headline:
      'Open-Weights Coding Models Cut Local Inference Latency in Half for Everyday Developer Laptops',
    standfirst:
      'Quantized reasoning checkpoints and streamlined KV-cache compression let engineers run private, high-accuracy code assistants offline without cloud GPU overhead.',
    dateline: 'SAN FRANCISCO',
    author: 'The Brightside Engineering Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://huggingface.co/blog',
    publishedIso: new Date().toISOString(),
    readTimeMinutes: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Open-weights research accelerates private, low-latency developer tooling.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'A new wave of compact open-weights coding models is bringing near-frontier refactoring and test-generation capability directly onto standard developer laptops.',
      'By pairing structured pruning with fast speculative decoding, open-source maintainers have made local inference practical for everyday pull-request reviews and air-gapped environments.',
    ],
  },
  {
    id: 'open-source-runtime-tooling-milestone-fallback',
    slug: 'open-source-runtime-tooling-milestone-fallback',
    category: 'tech-updates',
    kicker: 'Tech Updates · The Brightside Archive',
    headline:
      'Modern Build & Runtime Ecosystems Converge on Faster Native Compilers and Zero-Config Diagnostics',
    standfirst:
      'Cross-language tooling collaborations slash CI build times across TypeScript, Rust, and PostgreSQL stacks while simplifying observability for lean engineering teams.',
    dateline: 'GLOBAL',
    author: 'The Brightside Engineering Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://github.blog',
    publishedIso: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    readTimeMinutes: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Faster native build pipelines free engineers to spend more time on architecture.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'Open-source toolchain teams have shipped incremental compilation and native bundler upgrades that trim multi-minute continuous integration pipelines down to seconds.',
      'Improved structured diagnostics and standard telemetry hooks mean smaller teams can maintain production reliability without heavy operational toil.',
    ],
  },
  {
    id: 'chennai-bengaluru-bootstrapped-devtools-fallback',
    slug: 'chennai-bengaluru-bootstrapped-devtools-fallback',
    category: 'startup-stories',
    kicker: 'Startup Stories · The Brightside Archive',
    headline:
      'Bootstrapped Developer-Tool Founders Across Chennai and Bengaluru Hit Global Adoption Milestones',
    standfirst:
      'Engineering-led SaaS teams focused on database reliability, API testing, and clean documentation prove sustainable profitability can scale worldwide.',
    dateline: 'CHENNAI & BENGALURU',
    author: 'The Brightside Engineering Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://thebrightside.local/',
    publishedIso: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    readTimeMinutes: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Product-first engineering teams building developer infrastructure from India for the world.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'A growing cohort of Indian developer-tool startups is reaching global engineering teams through open-source core products, transparent pricing, and disciplined craftsmanship.',
      'Rather than chasing hype cycles, founders are investing deeply in performance benchmarks, responsive community support, and long-term engineering careers.',
    ],
  },
  {
    id: 'india-digital-public-infra-milestone-fallback',
    slug: 'india-digital-public-infra-milestone-fallback',
    category: 'india-politics',
    kicker: 'India Politics · The Brightside Archive',
    headline:
      'India Expands Open Digital Public Infrastructure and Semiconductor Research Grants for Universities',
    standfirst:
      'Public-sector engineering programs broaden open-API standards and chip-design lab access across state technical colleges, strengthening long-term R&D capacity.',
    dateline: 'NEW DELHI',
    author: 'The Brightside Policy Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://thebrightside.local/',
    publishedIso: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    readTimeMinutes: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Public-interest technology infrastructure continues to expand open developer ecosystems.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'New national research allocations are giving engineering students hands-on access to electronic design automation tools and high-performance compute clusters.',
      'Open protocol initiatives in payments and verifiable credentials continue to demonstrate how interoperable public APIs can accelerate private innovation.',
    ],
  },
  {
    id: 'tamil-nadu-tech-corridors-expansion-fallback',
    slug: 'tamil-nadu-tech-corridors-expansion-fallback',
    category: 'tamil-nadu-politics',
    kicker: 'Tamil Nadu Politics · The Brightside Archive',
    headline:
      'Tamil Nadu Accelerates Tier-2 IT Parks and Clean-Energy Global Capability Centres Beyond Chennai',
    standfirst:
      'New TIDEL Neo campuses and green-grid commitments bring high-skill software engineering roles closer to Coimbatore, Madurai, and Trichy.',
    dateline: 'CHENNAI',
    author: 'The Brightside Regional Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://thebrightside.local/',
    publishedIso: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    readTimeMinutes: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Distributed technology parks expand engineering opportunities across Tamil Nadu.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'Regional technology corridors across Tamil Nadu are pairing modern plug-and-play workspaces with solar-backed industrial grids and improved transit links.',
      'The distributed model enables software engineers to build global products while remaining close to home communities across tier-2 and tier-3 cities.',
    ],
  },
  {
    id: 'people-open-source-engineering-leadership-fallback',
    slug: 'people-open-source-engineering-leadership-fallback',
    category: 'people',
    matchedPerson: 'Andrej Karpathy',
    kicker: 'People · The Brightside Archive',
    headline:
      'Andrej Karpathy Shares Minimalist Open-Source Educational Guides for Building Modern Neural Nets',
    standfirst:
      'Hands-on, first-principles engineering walkthroughs empower software developers worldwide to understand transformers and training loops from scratch.',
    dateline: 'GLOBAL',
    author: 'The Brightside Engineering Desk',
    sourceName: 'The Brightside Archive',
    sourceUrl: 'https://thebrightside.local/',
    publishedIso: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    readTimeMinutes: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85',
    imageCaption: 'Clear first-principles technical education makes frontier AI accessible to every engineer.',
    imageCredit: 'Source: The Brightside Archive',
    body: [
      'Open educational repositories continue to demystify complex deep-learning architectures into concise, readable reference implementations.',
      'Software engineers entering AI systems work increasingly rely on these transparent, hands-on primers to build durable mental models.',
    ],
  },
];
