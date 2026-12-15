import { XMLParser } from 'fast-xml-parser';

export const REFRESH_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

const FEEDS = [
  {
    name: 'Good News Network',
    url: 'https://www.goodnewsnetwork.org/feed/',
    region: 'Global',
  },
  {
    name: 'The Better India',
    url: 'https://thebetterindia.com/feed/',
    region: 'India',
  },
  {
    name: 'Happy Eco News',
    url: 'https://happyeconews.com/feed/',
    region: 'Planet',
  },
  {
    name: 'Reasons to be Cheerful',
    url: 'https://reasonstobecheerful.world/feed/',
    region: 'Solutions',
  },
  {
    name: 'GoodGoodGood',
    url: 'https://www.goodgoodgood.co/articles/rss.xml',
    region: 'Global',
  },
  {
    name: 'The Optimist Daily',
    url: 'https://www.optimistdaily.com/feed/',
    region: 'Global',
  },
];

// Hard blocklist: keep the newspaper 100% uplifting, dignified, and free of obituaries,
// institutional memos, clickbait, podcast transcripts, or distressing headlines.
const NEGATIVE_OR_NOISE_PATTERNS = [
  /\b(dies|died|death|dead|obituary|funeral|mourns|passed away)\b/i,
  /\b(murder|killed|killing|shooting|massacre|terror|warfare|airstrike|bombing)\b/i,
  /\b(abuse|assault|rape|trafficking|arrested|convicted|lawsuit|indicted|scandal)\b/i,
  /\b(cyclone|hurricane|earthquake|wildfire|tsunami|catastrophe|tragedy)\b/i,
  /\b(step down|steps down|resigns|named head|appointed as|invites media|press release)\b/i,
  /\b(podcast transcript|what we[’']re reading|good news from this week|weekly roundup|gift guide)\b/i,
  /\b(boxers or briefs|urologist|stripper|strippers|nsfw|sex|lingerie|dating app)\b/i,
  /\b(sponsored|advertisement|promo code|black friday|cyber monday)\b/i,
];

const POSITIVE_SIGNAL_PATTERNS = [
  /\b(breakthrough|milestone|historic|triumph|record[- ]breaking|first[- ]ever)\b/i,
  /\b(restored|restores|restoration|rewild|rebound|bounce back|thriving|flourish|revival)\b/i,
  /\b(cancer[- ]free|cured|healed|sight restored|saved|rescued|remission|life[- ]saving)\b/i,
  /\b(solar|renewable|clean energy|zero[- ]waste|biodegradable|coral|forest|trees|wildlife|tiger|whale|pollinator)\b/i,
  /\b(planted|builds|built|invents|invented|created|transforms|turning|upcycling)\b/i,
  /\b(free|scholarship|college|students|children|kids|villages|community|volunteers|neighbors|neighbours)\b/i,
  /\b(kindness|generosity|uplifting|hopeful|hope|joy|gratitude|thankful|inspiring|hero)\b/i,
  /\b(funding|boost|grant|preserve|protected|sanctuary|permanent preserve|conservation)\b/i,
];

function isEditorialPositive(headline, standfirst) {
  const combined = `${headline} ${standfirst}`;
  for (const rx of NEGATIVE_OR_NOISE_PATTERNS) {
    if (rx.test(headline)) return false;
  }
  // Also reject obvious tragedy/crime/transcript markers in summary
  if (/\b(podcast transcript|stripper|strippers|urologist|obituary|dies at \d+)\b/i.test(combined)) {
    return false;
  }
  return true;
}

function scorePositivity(article) {
  const headline = article.headline || '';
  const text = `${headline} ${article.standfirst || ''}`;
  let score = 0;

  for (const rx of POSITIVE_SIGNAL_PATTERNS) {
    if (rx.test(headline)) score += 3;
    else if (rx.test(text)) score += 1;
  }

  // Prefer substantive stories with rich readable paragraphs
  if (article.body.length >= 4) score += 2;
  else if (article.body.length >= 2) score += 1;

  // Prefer articles with a real publisher photo (not fallback)
  if (!article.imageUrl.includes('images.unsplash.com')) score += 1;

  // Gentle recency boost (up to +3 for stories from the last 48h)
  const ageHours = (Date.now() - new Date(article.publishedIso).getTime()) / 3600000;
  if (ageHours <= 24) score += 3;
  else if (ageHours <= 72) score += 2;
  else if (ageHours <= 168) score += 1;

  return score;
}

const FALLBACK_IMAGES = {
  environment:
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=85',
  science:
    'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1400&q=85',
  community:
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1400&q=85',
  innovation:
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1400&q=85',
  culture:
    'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?auto=format&fit=crop&w=1400&q=85',
  world:
    'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1400&q=85',
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

let cache = {
  data: null,
  fetchedAt: 0,
};

function decodeEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#8217;|&#x2019;|&rsquo;/g, '’')
    .replace(/&#8216;|&#x2018;|&lsquo;/g, '‘')
    .replace(/&#8220;|&#x201C;|&ldquo;/g, '“')
    .replace(/&#8221;|&#x201D;|&rdquo;/g, '”')
    .replace(/&#8211;|&#x2013;|&ndash;/g, '–')
    .replace(/&#8212;|&#x2014;|&mdash;/g, '—')
    .replace(/&#8230;|&hellip;/g, '…')
    .replace(/&#038;|&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function stripHtml(html = '') {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<figure[\s\S]*?<\/figure>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function extractParagraphs(html = '', fallbackSummary = '') {
  const cleanedHtml = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '');

  const matches = cleanedHtml.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
  const paragraphs = matches
    .map((p) => stripHtml(p))
    .filter((p) => {
      if (p.length < 40) return false;
      const lower = p.toLowerCase();
      if (lower.startsWith('the post ') && lower.includes('appeared first on')) return false;
      if (lower.includes('subscribe to our newsletter')) return false;
      if (lower.includes('featured image')) return false;
      if (lower.startsWith('photo credit') || lower.startsWith('image credit')) return false;
      return true;
    });

  if (paragraphs.length > 0) {
    return paragraphs.slice(0, 12);
  }

  const plain = stripHtml(fallbackSummary)
    .replace(/The post .* appeared first on .*/i, '')
    .trim();
  return plain ? [plain] : [];
}

function extractText(val) {
  if (!val) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (Array.isArray(val)) return extractText(val[0]);
  if (typeof val === 'object') {
    return extractText(val['#text'] || val.name || val['@_title'] || '');
  }
  return '';
}

function truncateAtWord(text, maxLen = 240) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function isBadImageUrl(url = '') {
  const lower = url.toLowerCase();
  return (
    !lower.startsWith('http') ||
    lower.includes('gravatar.com') ||
    lower.includes('pixel') ||
    lower.includes('1x1') ||
    lower.includes('logo') ||
    lower.includes('icon') ||
    lower.includes('avatar') ||
    lower.includes('badge') ||
    lower.endsWith('.svg')
  );
}

function extractImage(item, rawContent = '', category = 'world') {
  // 1. media:content
  const mediaContent = item['media:content'];
  if (mediaContent) {
    const list = Array.isArray(mediaContent) ? mediaContent : [mediaContent];
    for (const m of list) {
      const url = m?.['@_url'];
      if (url && typeof url === 'string' && !isBadImageUrl(url)) {
        return url;
      }
    }
  }

  // 2. media:thumbnail
  const mediaThumb = item['media:thumbnail'];
  if (mediaThumb) {
    const url = Array.isArray(mediaThumb) ? mediaThumb[0]?.['@_url'] : mediaThumb?.['@_url'];
    if (url && typeof url === 'string' && !isBadImageUrl(url)) {
      return url;
    }
  }

  // 3. enclosure
  const enclosure = item.enclosure;
  if (enclosure) {
    const enc = Array.isArray(enclosure) ? enclosure[0] : enclosure;
    const url = enc?.['@_url'];
    const type = enc?.['@_type'] || '';
    if (url && !isBadImageUrl(url) && (type.startsWith('image') || /\.(jpg|jpeg|png|webp)/i.test(url))) {
      return url;
    }
  }

  // 4. First valid <img> in content or description
  const imgMatches = [...String(rawContent).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
  for (const match of imgMatches) {
    const src = decodeEntities(match[1] || '');
    if (!isBadImageUrl(src)) {
      return src;
    }
  }

  return FALLBACK_IMAGES[category] || FALLBACK_IMAGES.world;
}

function shortHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 6);
}

function createSlug(title, link) {
  const base = title
    .toLowerCase()
    .replace(/[’'"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68)
    .replace(/-+$/, '');
  return `${base || 'story'}-${shortHash(link || title)}`;
}

function classifyCategory(title, categories, summary) {
  const text = `${title} ${categories.join(' ')} ${summary}`.toLowerCase();

  if (
    /\b(climate|forest|tree|ocean|coral|wildlife|solar|wind|renewable|nature|species|river|planet|earth|conservation|bird|whale|bee|garden|rewild|clean energy|eco)\b/.test(
      text
    )
  ) {
    return 'environment';
  }
  if (
    /\b(science|medical|health|cancer|vaccine|brain|doctor|hospital|therapy|cure|research|study|space|nasa|gene|mental health|blind|sight|hearing|disease|patient)\b/.test(
      text
    )
  ) {
    return 'science';
  }
  if (
    /\b(tech|innovation|ai|robot|battery|startup|electric|ev|invent|engineer|prototype|biodegradable|recycling|plastic|hydrogen|breakthrough|app)\b/.test(
      text
    )
  ) {
    return 'innovation';
  }
  if (
    /\b(art|music|book|library|museum|film|cinema|heritage|craft|festival|poetry|theatre|design|architecture|history|culture|dance|chef|food)\b/.test(
      text
    )
  ) {
    return 'culture';
  }
  if (
    /\b(community|school|student|teacher|village|volunteer|kindness|neighbor|neighbour|elderly|youth|homeless|charity|hero|family|education|women|farmer|rural)\b/.test(
      text
    )
  ) {
    return 'community';
  }
  return 'world';
}

const KICKER_LABELS = {
  environment: 'Environment & Planet',
  science: 'Science & Health',
  innovation: 'Innovation & Tech',
  community: 'Community & Society',
  culture: 'Culture & Arts',
  world: 'World Progress',
};

function estimateReadTime(paragraphs) {
  const words = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(10, Math.round(words / 210)));
}

async function fetchSingleFeed(feed) {
  const res = await fetch(feed.url, {
    headers: {
      'User-Agent': 'TheBrightsideNews/1.0 (+https://thebrightside.news)',
      Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${feed.name}`);
  }

  const xml = await res.text();
  const parsed = parser.parse(xml);
  const channel = parsed?.rss?.channel || parsed?.feed;
  const rawItems = channel?.item || channel?.entry || [];
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];

  return items
    .slice(0, 10)
    .map((item) => {
      const headline = stripHtml(
        typeof item.title === 'object' ? item.title?.['#text'] || '' : item.title || ''
      );
      if (!headline || headline.length < 12) return null;

      const link =
        typeof item.link === 'object'
          ? item.link?.['@_href'] || item.link?.['#text'] || ''
          : String(item.link || '').trim();

      const rawCategories = item.category
        ? (Array.isArray(item.category) ? item.category : [item.category]).map((c) =>
            stripHtml(typeof c === 'object' ? c?.['#text'] || c?.['@_term'] || '' : String(c))
          )
        : [];

      const contentEncoded = item['content:encoded'] || item.content || '';
      const rawDesc =
        typeof item.description === 'object'
          ? item.description?.['#text'] || ''
          : item.description || item.summary || '';

      const standfirstRaw = stripHtml(rawDesc)
        .replace(/The post .* appeared first on .*/i, '')
        .trim();
      const standfirst = truncateAtWord(standfirstRaw, 250);

      if (!isEditorialPositive(headline, standfirst)) return null;

      const body = extractParagraphs(contentEncoded || rawDesc, standfirst);
      if (body.length === 0) return null;

      const category = classifyCategory(headline, rawCategories, standfirst);
      const imageUrl = extractImage(item, `${contentEncoded} ${rawDesc}`, category);

      const pubDateRaw = item.pubDate || item.published || item.updated || new Date().toISOString();
      const parsedDate = new Date(pubDateRaw);
      const publishedIso = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      const authorExtracted = stripHtml(
        extractText(item['dc:creator']) || extractText(item.author)
      );
      const author =
        authorExtracted && !authorExtracted.includes('[object')
          ? authorExtracted
          : `${feed.name} Desk`;

      const slug = createSlug(headline, link);

      return {
        id: slug,
        slug,
        category,
        kicker: `${KICKER_LABELS[category]} · ${feed.name}`,
        headline,
        standfirst: standfirst || body[0].slice(0, 220),
        dateline: feed.region.toUpperCase(),
        author,
        sourceName: feed.name,
        sourceUrl: link,
        publishedIso,
        readTimeMinutes: estimateReadTime(body),
        imageUrl,
        imageCaption: `${headline} — Reported via ${feed.name}.`,
        imageCredit: `Source: ${feed.name}`,
        body,
      };
    })
    .filter(Boolean);
}

export async function getAggregatedNews({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cache.data && now - cache.fetchedAt < REFRESH_INTERVAL_MS) {
    return {
      ...cache.data,
      cached: true,
    };
  }

  const results = await Promise.allSettled(FEEDS.map((f) => fetchSingleFeed(f)));

  const activeSources = [];
  const failedSources = [];
  let allArticles = [];

  results.forEach((result, idx) => {
    const feed = FEEDS[idx];
    if (result.status === 'fulfilled' && result.value.length > 0) {
      activeSources.push(feed.name);
      allArticles = allArticles.concat(result.value);
    } else {
      failedSources.push({
        name: feed.name,
        reason: result.status === 'rejected' ? result.reason?.message : 'No items',
      });
    }
  });

  // Deduplicate by normalized headline & sort newest first
  const seen = new Set();
  const deduped = [];
  for (const article of allArticles) {
    const key = article.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50);
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(article);
    }
  }

  // Score every story by genuine positivity & editorial depth, then sort highest-scoring first
  deduped.sort((a, b) => {
    const scoreDiff = scorePositivity(b) - scorePositivity(a);
    if (scoreDiff !== 0) return scoreDiff;
    return new Date(b.publishedIso).getTime() - new Date(a.publishedIso).getTime();
  });

  // Interleave sources while preserving positivity priority so the front page is uplifting & varied
  const balanced = [];
  const bySource = new Map();
  for (const art of deduped) {
    if (!bySource.has(art.sourceName)) bySource.set(art.sourceName, []);
    bySource.get(art.sourceName).push(art);
  }
  const sourceQueues = Array.from(bySource.values());
  let added = true;
  while (added && balanced.length < 40) {
    added = false;
    for (const q of sourceQueues) {
      if (q.length > 0) {
        balanced.push(q.shift());
        added = true;
      }
    }
  }

  const fetchedAt = Date.now();
  const payload = {
    fetchedAt: new Date(fetchedAt).toISOString(),
    nextRefreshAt: new Date(fetchedAt + REFRESH_INTERVAL_MS).toISOString(),
    refreshIntervalMinutes: 30,
    totalCount: balanced.length,
    activeSources,
    failedSources,
    articles: balanced,
  };

  if (balanced.length > 0) {
    cache = {
      data: payload,
      fetchedAt,
    };
  }

  return {
    ...payload,
    cached: false,
  };
}
