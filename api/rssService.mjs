import fs from 'node:fs';
import { XMLParser } from 'fast-xml-parser';

const CONFIG_URL = new URL('../news.config.json', import.meta.url);

export const REFRESH_INTERVAL_MS = 30 * 60 * 1000; // Default 30 minutes

const DEFAULT_FALLBACK_POOLS = {
  people: [
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=85',
  ],
  'india-politics': [
    'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1400&q=85',
  ],
  'tamil-nadu-politics': [
    'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1616843413587-9e3a37f7bbd8?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1590766940554-634a7ed41450?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1400&q=85',
  ],
  ai: [
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1400&q=85',
  ],
  'tech-updates': [
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
  ],
  'startup-stories': [
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=85',
  ],
  default: [
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=85',
  ],
};

// Built-in hard mood-protection patterns (always enforced alongside news.config.json)
const BUILTIN_NEGATIVE_PATTERNS = [
  /\b(dies|died|death|deaths|dead|dying|obituary|funeral|mourns|passed away|fatal|fatality|suicide)\b/i,
  /\b(murder|murdered|killed|killing|killings|homicide|shooting|stabbing|massacre|terror|terrorist|bombing|airstrike|warfare|casualties|genocide)\b/i,
  /\b(rape|assault|abuse|harassment|trafficking|kidnap|arrest|arrested|jailed|prison|convicted|indicted|chargesheet|smuggling|misconduct|suspends)\b/i,
  /\b(scam|fraud|scandal|corruption|bribe|bribery|embezzlement|money laundering)\b/i,
  /\b(slams|slammed|blasts|blasted|rips|hits out|lashes out|mocks|taunts|jibes|fumes|outrage|backlash|uproar|ruckus|feud|rift)\b/i,
  /\b(clash|clashes|riot|riots|curfew|mob|protest|protests|boycott|walkout|dharna|agitation|bandh|stone pelting|lathi|tear gas)\b/i,
  /\b(layoff|layoffs|laid off|job cuts|downsizing|bankrupt|bankruptcy|insolvency|shuts down|collapses|wipeout|recession)\b/i,
  /\b(shares fall|shares drop|shares plunge|shares tumble|shares slip|stock falls|stock drops|stock plunges|stock crashes|market crash)\b/i,
  /\b(security incident|data breach|ransomware|cyberattack|malware|phishing|hacked|outage|downtime|zero-day exploited|vulnerability exploited|security flaw|flaws sit open)\b/i,
  /\b(cyclone|cyclonic|hurricane|earthquake|wildfire|tsunami|catastrophe|tragedy|tragic|disaster|derailment|explosion|floods|drought|famine|crop loss|devastated|devastation)\b/i,
  /\b(lawsuit|sued|sues|antitrust|penalty|fined|horrific|shocking|grim|bleak|nightmare|doomsday|existential threat|toxic|burnout|depressing|grief)\b/i,
  /\b(liability|crackdown|crack down|clampdown|restrict|restricts|restriction|restrictions|curb|curbs|subpoena|probe|investigation|investigate|scrutiny|threaten|threatens|threatening|censor|censorship|surveillance)\b/i,
  /\b(trade sanctions|export sanctions|imposes sanctions|us sanctions|real-name verification|id checks|block open-weight|block open-source)\b/i,
  /\b(block\s+\S+(?:\s+\S+){0,3}\s+downloads|force\s+\S+(?:\s+\S+){0,3}\s+checks|bills?\s+target\s+ai|lawmakers\s+target)\b/i,
  /\b(drubbing|on edge|warn|warns|warned|warning|bubble|could hit|safety lags|lags behind|idles|backfire|struggles|struggling|stumbles|faces heat|under fire|sparks concern|raises alarm|alarm bells)\b/i,
  /\b(is dead|the death of|dark side of|ugly truth|worst ever|failing badly|panic over|warns of collapse)\b/i,
  /\b(sponsored|advertisement|promo code|black friday|cyber monday|gift guide|horoscope|astrology|stripper|nsfw|lingerie)\b/i,
];

const BLOCKED_SOURCES = new Set([
  'instagram',
  'facebook',
  'tiktok',
  'pinterest',
  'snapchat',
  'threads',
  'x',
  'twitter',
]);

// Extra strict conflict/mudslinging filter for political coverage so only constructive governance passes
const POLITICS_CONFLICT_PATTERNS = [
  /\b(opposes|opposed|criticises|criticizes|condemns|accuses|accused|allegation|allegations|targets|takes a dig|hits back|counter-attack)\b/i,
  /\b(war of words|heated exchange|controversy|controversial|row over|tussle|deadlock|stalemate|defection|rebellion|expelled|suspended|disqualified)\b/i,
  /\b(ed summons|cbi probe|raid|raided|bail plea|verdict|contempt|defamation|communal|hate speech|polarisation|polarization|dynasty)\b/i,
  /\b(seat-sharing row|rally against|hunger strike|black flag|effigy|liquor tragedy|hooch|custodial|encounter)\b/i,
  /\b(fails to|failed to|failure|blames|blamed|demands resignation|resigns|step down|steps down|sacked|ousted|cancels|cancelled|canceled|quashes|quashed|strikes down|struck down|tamil nadu today)\b/i,
];

// Required constructive governance signal for political topics
const POLITICS_CONSTRUCTIVE_PATTERNS = [
  /\b(launch|launches|launched|approves|approved|inaugurates|inaugurated|opens|opened|unveils|unveiled|announces|announced|sanctions|flags off|lays foundation)\b/i,
  /\b(investment|invests|mou|policy|scheme|welfare|infrastructure|metro|railway|airport|expressway|highway|port|corridor)\b/i,
  /\b(semiconductor|it park|tidel|gcc|startup|ai mission|digital india|digital public infrastructure|upi|fintech|tech hub|manufacturing|export)\b/i,
  /\b(solar|renewable|green energy|clean energy|hydrogen|ev|electric vehicle|sustainability|water conservation|afforestation)\b/i,
  /\b(education|scholarship|university|college|school|students|skill|upskilling|hospital|healthcare|research|isro|space)\b/i,
  /\b(growth|record|milestone|boost|boosts|reform|modernization|initiative|grant|funding|jobs|employment|empower|women|farmers)\b/i,
];

// Software Engineer value boost patterns
const SE_VALUE_PATTERNS = [
  /\b(software|engineering|engineer|developer|developers|dev|programming|code|coding|compiler|runtime|framework|library|sdk|api)\b/i,
  /\b(open[- ]source|open weights|github|git|linux|kernel|rust|typescript|javascript|python|golang|go|c\+\+|java|webassembly|wasm)\b/i,
  /\b(ai|artificial intelligence|llm|machine learning|neural|transformer|agent|agentic|inference|benchmark|reasoning|fine[- ]tuning|rag|gpu|cuda)\b/i,
  /\b(cloud|kubernetes|docker|database|postgresql|postgres|sqlite|distributed|architecture|latency|throughput|performance|scalability|microservices)\b/i,
  /\b(semiconductor|chip|silicon|processor|datacenter|data center|compute|startup|saas|founder|bootstrapped|deep tech|tech hub|gcc|digital public infrastructure|upi)\b/i,
];

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'over',
  'under',
  'about',
  'news',
  'updates',
  'stories',
  'story',
  'latest',
  'today',
  'top',
  'new',
  'of',
  'in',
  'on',
  'at',
  'to',
  'by',
  'a',
  'an',
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

// Cache keyed by normalized config signature so edits to news.config.json automatically invalidate cache
const cacheBySignature = new Map();

function shortHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildWordBoundaryRegex(term) {
  const cleaned = String(term || '').trim();
  if (!cleaned) return null;
  const escaped = escapeRegExp(cleaned).replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
}

function inferRegionForTopic(topic) {
  if (topic.region) return String(topic.region).toUpperCase();
  const combined = `${topic.id || ''} ${topic.label || ''}`.toLowerCase();
  if (
    /\b(india|indian|tamil nadu|chennai|bengaluru|bangalore|mumbai|delhi|hyderabad|coimbatore|madurai|kerala|karnataka|maharashtra|isro|upi)\b/.test(
      combined
    )
  ) {
    return 'IN';
  }
  return 'US';
}

function deriveKeywordsFromLabel(label = '', id = '') {
  const normalizedLabel = String(label).trim().toLowerCase();
  const tokens = `${normalizedLabel} ${String(id).replace(/[-_]+/g, ' ').toLowerCase()}`
    .split(/[^a-z0-9+#.]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  const out = new Set();
  if (normalizedLabel) out.add(normalizedLabel);
  for (const t of tokens) out.add(t);
  return Array.from(out);
}

const MS_PER_DAY = 86_400_000;

function formatGoogleWhenToken(maxAgeDays) {
  const days = Math.max(1, Math.ceil(Number(maxAgeDays) || 7));
  return `when:${days}d`;
}

function applyMaxAgeWindow(query, maxAgeDays) {
  const cleaned = String(query || '')
    .replace(/\bwhen:\d+[dhmy]\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return `${cleaned} ${formatGoogleWhenToken(maxAgeDays)}`;
}

function deriveQueriesFromLabel(label = '', maxAgeDays = 7) {
  const clean = String(label).trim();
  if (!clean) return [];
  const quoted = clean.includes(' ') ? `"${clean}"` : clean;
  const whenToken = formatGoogleWhenToken(maxAgeDays);
  return [
    `${quoted} (launch OR breakthrough OR release OR milestone OR innovation OR open source OR growth) ${whenToken}`,
    `${quoted} (update OR engineering OR initiative OR progress OR success OR investment) ${whenToken}`,
  ];
}

function normalizeConfig(raw = {}) {
  const maxArticles = Math.max(1, Math.min(100, Number(raw.maxArticles) || 25));
  const rawMaxAgeDays = Number(raw.maxAgeDays);
  const maxAgeDays =
    Number.isFinite(rawMaxAgeDays) && rawMaxAgeDays > 0
      ? Math.min(365, rawMaxAgeDays)
      : 7;
  const refreshIntervalMinutes = Math.max(1, Math.min(1440, Number(raw.refreshIntervalMinutes) || 30));
  const readerProfile = String(raw.readerProfile || 'Software Engineer').trim();
  const people = Array.isArray(raw.people)
    ? raw.people.map((p) => String(p).trim()).filter(Boolean)
    : [];

  const rawTopics = Array.isArray(raw.topics) ? raw.topics : [];
  const topics = rawTopics
    .map((t) => {
      if (!t || typeof t !== 'object') return null;
      const id = String(t.id || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const label = String(t.label || id).trim();
      if (!id || !label) return null;

      const enabled = t.enabled !== false;
      const type = t.type === 'people' || id === 'people' ? 'people' : 'topic';
      const region = inferRegionForTopic({ ...t, id, label });
      const rawTopicMax = Number(t.maxArticles);
      const topicMaxArticles =
        Number.isFinite(rawTopicMax) && rawTopicMax > 0
          ? Math.min(maxArticles, Math.floor(rawTopicMax))
          : null;
      const queries =
        Array.isArray(t.queries) && t.queries.length > 0
          ? t.queries.map((q) => applyMaxAgeWindow(String(q).trim(), maxAgeDays)).filter(Boolean)
          : type === 'people'
            ? []
            : deriveQueriesFromLabel(label, maxAgeDays);
      const keywords =
        Array.isArray(t.keywords) && t.keywords.length > 0
          ? t.keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
          : deriveKeywordsFromLabel(label, id);
      const feeds = Array.isArray(t.feeds)
        ? t.feeds.map((f) => String(f).trim()).filter(Boolean)
        : [];
      const fallbackImage =
        typeof t.fallbackImage === 'string' && t.fallbackImage.startsWith('http')
          ? t.fallbackImage
          : (DEFAULT_FALLBACK_POOLS[id] || DEFAULT_FALLBACK_POOLS.default)[0];

      return {
        id,
        label,
        enabled,
        type,
        region,
        maxArticles: topicMaxArticles,
        queries,
        keywords,
        feeds,
        fallbackImage,
      };
    })
    .filter(Boolean);

  const rawSentiment = raw.sentiment && typeof raw.sentiment === 'object' ? raw.sentiment : {};
  const sentiment = {
    strictPositive: rawSentiment.strictPositive !== false,
    positiveKeywords: Array.isArray(rawSentiment.positiveKeywords)
      ? rawSentiment.positiveKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
      : [],
    blockedKeywords: Array.isArray(rawSentiment.blockedKeywords)
      ? rawSentiment.blockedKeywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
      : [],
  };

  return {
    maxArticles,
    maxAgeDays,
    refreshIntervalMinutes,
    readerProfile,
    people,
    topics,
    sentiment,
  };
}

export function loadNewsConfig(configOverride = null) {
  let baseRaw = {};
  let fileMtimeMs = 0;

  try {
    const stat = fs.statSync(CONFIG_URL);
    fileMtimeMs = stat.mtimeMs;
    const text = fs.readFileSync(CONFIG_URL, 'utf-8');
    baseRaw = JSON.parse(text);
  } catch (err) {
    if (!configOverride) {
      throw new Error(`Failed to read news.config.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  let mergedRaw = baseRaw;
  if (configOverride && typeof configOverride === 'object') {
    mergedRaw = {
      ...baseRaw,
      ...configOverride,
      sentiment: {
        ...(baseRaw.sentiment || {}),
        ...(configOverride.sentiment || {}),
      },
    };
  }

  const normalized = normalizeConfig(mergedRaw);
  const signature = shortHash(JSON.stringify(normalized));

  return {
    ...normalized,
    _meta: {
      fileMtimeMs,
      signature,
      isOverride: Boolean(configOverride),
    },
  };
}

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
  const lower = String(url).toLowerCase();
  return (
    !lower.startsWith('http') ||
    lower.includes('gravatar.com') ||
    lower.includes('news.google.com') ||
    lower.includes('googleusercontent.com') ||
    lower.includes('gstatic.com') ||
    lower.includes('pixel') ||
    lower.includes('1x1') ||
    lower.includes('logo') ||
    lower.includes('icon') ||
    lower.includes('favicon') ||
    lower.includes('avatar') ||
    lower.includes('badge') ||
    lower.endsWith('.svg')
  );
}

function getFallbackPool(topic) {
  const pool = [...(DEFAULT_FALLBACK_POOLS[topic.id] || DEFAULT_FALLBACK_POOLS.default)];
  if (topic.fallbackImage && !pool.includes(topic.fallbackImage)) {
    pool.unshift(topic.fallbackImage);
  }
  return pool;
}

function pickFallbackImage(topic, seed) {
  const pool = getFallbackPool(topic);
  const idx = parseInt(shortHash(seed), 36) % pool.length;
  return pool[idx] || DEFAULT_FALLBACK_POOLS.default[0];
}

function extractImage(item, rawContent = '', topic, seed = '') {
  const mediaContent = item['media:content'];
  if (mediaContent) {
    const list = Array.isArray(mediaContent) ? mediaContent : [mediaContent];
    for (const m of list) {
      const url = m?.['@_url'];
      if (url && typeof url === 'string' && !isBadImageUrl(url)) {
        return { url, isFallback: false };
      }
    }
  }

  const mediaThumb = item['media:thumbnail'];
  if (mediaThumb) {
    const url = Array.isArray(mediaThumb) ? mediaThumb[0]?.['@_url'] : mediaThumb?.['@_url'];
    if (url && typeof url === 'string' && !isBadImageUrl(url)) {
      return { url, isFallback: false };
    }
  }

  const enclosure = item.enclosure;
  if (enclosure) {
    const enc = Array.isArray(enclosure) ? enclosure[0] : enclosure;
    const url = enc?.['@_url'];
    const type = enc?.['@_type'] || '';
    if (url && !isBadImageUrl(url) && (type.startsWith('image') || /\.(jpg|jpeg|png|webp)/i.test(url))) {
      return { url, isFallback: false };
    }
  }

  const imgMatches = [...String(rawContent).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
  for (const match of imgMatches) {
    const src = decodeEntities(match[1] || '');
    if (!isBadImageUrl(src)) {
      return { url: src, isFallback: false };
    }
  }

  return { url: pickFallbackImage(topic, seed), isFallback: true };
}

function createSlug(title, link) {
  const base = title
    .toLowerCase()
    .replace(/[’'"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68)
    .replace(/-+$/, '');
  return `${base || 'story'}-${shortHash(link || title).slice(0, 6)}`;
}

function estimateReadTime(paragraphs) {
  const words = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(10, Math.round(words / 200)));
}

function cleanDirectFeedSourceName(rawChannelTitle, fallbackHost) {
  const host = String(fallbackHost || '').toLowerCase();
  if (host.includes('thehindu.com')) return 'The Hindu';
  if (host.includes('livemint.com')) return 'Livemint';
  if (host.includes('huggingface.co')) return 'Hugging Face Blog';
  if (host.includes('github.blog')) return 'GitHub Blog';
  if (host.includes('aws.amazon.com')) return 'AWS News Blog';
  if (host.includes('blog.google')) return 'Google AI Blog';
  if (host.includes('claude.dev')) return 'Claude Dev Blog';
  if (host.includes('uber.com')) return 'Uber Blog';

  const cleaned = stripHtml(rawChannelTitle || '');
  if (!cleaned) return fallbackHost || 'Curated Desk';
  if (cleaned.length > 36 && cleaned.includes('|')) {
    const tail = cleaned.split('|').pop()?.trim();
    if (tail && tail.length >= 3 && tail.length <= 36) return tail;
  }
  return cleaned.length > 40 ? fallbackHost || cleaned.slice(0, 36) : cleaned;
}

function cleanGoogleHeadlineAndSource(rawTitle, itemSource) {
  let headline = stripHtml(rawTitle);
  let sourceName = stripHtml(extractText(itemSource));

  if (sourceName) {
    const suffixPattern = new RegExp(`\\s[-–—|]\\s${escapeRegExp(sourceName)}\\s*$`, 'i');
    headline = headline.replace(suffixPattern, '').trim();
  } else {
    const match = headline.match(/^(.*?)\s[-–—]\s([^-–—]{2,48})$/);
    if (match && match[1].length >= 16) {
      headline = match[1].trim();
      sourceName = match[2].trim();
    }
  }

  return {
    headline,
    sourceName: sourceName || 'Curated Desk',
  };
}

function extractRelatedFromGoogleDesc(rawDesc, mainHeadline) {
  const items = [];
  const liMatches = [...String(rawDesc).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
  const mainNorm = mainHeadline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);

  for (const m of liMatches) {
    const text = stripHtml(m[1] || '');
    const norm = text.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    if (text.length >= 20 && norm !== mainNorm) {
      items.push(text);
    }
  }
  return items.slice(0, 2);
}

function isRedundantDescription(descText, headline, sourceName) {
  if (!descText || descText.length < 35) return true;
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const d = norm(descText);
  const h = norm(headline);
  const s = norm(sourceName);

  if (d === h) return true;
  if (d === `${h} ${s}`.trim()) return true;
  if (h.length > 20 && d.startsWith(h) && d.length - h.length <= s.length + 18) return true;
  return false;
}

function synthesizeEditorialCopy({
  headline,
  sourceName,
  topic,
  matchedPerson,
  readerProfile,
  publishedIso,
  relatedSnippets,
}) {
  const dateLabel = new Date(publishedIso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const focusSubject = matchedPerson
    ? `${matchedPerson} in ${topic.label}`
    : topic.label;

  const standfirst = matchedPerson
    ? `${sourceName} highlights a constructive update involving ${matchedPerson} — selected for ${readerProfile} readers tracking ${topic.label}.`
    : `Constructive coverage from ${sourceName} in ${topic.label}, selected for ${readerProfile} readers following meaningful progress and engineering value.`;

  const body = [
    `${headline}. Reported by ${sourceName} on ${dateLabel}, this briefing was selected for your ${focusSubject} desk because it reflects constructive momentum relevant to ${readerProfile} readers.`,
  ];

  if (relatedSnippets && relatedSnippets.length > 0) {
    body.push(`Related coverage across outlets also notes: ${relatedSnippets.join(' · ')}.`);
  } else {
    body.push(
      `This story passed The Brightside's strict positive-signal filter, focusing on tangible releases, thoughtful leadership, ecosystem growth, and durable infrastructure rather than outrage or noise.`
    );
  }

  body.push(
    `Read the full primary dispatch directly at ${sourceName} using the source link below for complete technical details, quotes, and references.`
  );

  return { standfirst, body };
}

function extractCleanParagraphs(html = '', fallbackSummary = '') {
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
    return paragraphs.slice(0, 10);
  }

  const plain = stripHtml(fallbackSummary)
    .replace(/The post .* appeared first on .*/i, '')
    .trim();
  return plain.length >= 40 ? [plain] : [];
}

function isPoliticsTopic(topic) {
  return /politic/i.test(`${topic.id} ${topic.label}`);
}

function compileSentimentMatchers(config) {
  const blockedRegexes = [
    ...BUILTIN_NEGATIVE_PATTERNS,
    ...config.sentiment.blockedKeywords.map(buildWordBoundaryRegex).filter(Boolean),
  ];
  const positiveRegexes = config.sentiment.positiveKeywords
    .map(buildWordBoundaryRegex)
    .filter(Boolean);
  const peopleMatchers = config.people.map((person) => ({
    name: person,
    fullRegex: buildWordBoundaryRegex(person),
  }));

  return { blockedRegexes, positiveRegexes, peopleMatchers };
}

function findMatchedPerson(text, peopleMatchers) {
  for (const pm of peopleMatchers) {
    if (pm.fullRegex && pm.fullRegex.test(text)) {
      return pm.name;
    }
  }
  return null;
}

function matchesTopicCriteria(topic, text, peopleMatchers) {
  if (topic.type === 'people') {
    const matchedPerson = findMatchedPerson(text, peopleMatchers);
    return { matched: Boolean(matchedPerson), matchedPerson };
  }

  const keywords = topic.keywords || [];
  if (keywords.length === 0) {
    return { matched: true, matchedPerson: null };
  }

  for (const kw of keywords) {
    const rx = buildWordBoundaryRegex(kw);
    if (rx && rx.test(text)) {
      return { matched: true, matchedPerson: null };
    }
  }

  return { matched: false, matchedPerson: null };
}

function passesMoodProtection({ headline, rawDescText, topic, config, matchers, isDirectEngineeringFeed }) {
  const combined = `${headline} ${rawDescText}`;

  // 1. Hard mood-protection blocklist on headline and description
  for (const rx of matchers.blockedRegexes) {
    if (rx.test(headline)) return false;
  }
  for (const rx of BUILTIN_NEGATIVE_PATTERNS) {
    if (rx.test(combined)) return false;
  }

  // 2. Extra strict filtering for political topics: zero mudslinging, require constructive signal
  if (isPoliticsTopic(topic) && config.sentiment.strictPositive) {
    for (const rx of POLITICS_CONFLICT_PATTERNS) {
      if (rx.test(combined)) return false;
    }
    const hasConstructiveSignal = POLITICS_CONSTRUCTIVE_PATTERNS.some((rx) => rx.test(combined));
    if (!hasConstructiveSignal) return false;
  }

  // 3. When strictPositive is enabled, require a genuine positive/constructive signal
  //    (do not let neutral tech nouns alone bypass positivity on general news feeds)
  if (config.sentiment.strictPositive && !isDirectEngineeringFeed) {
    const hasPositive = matchers.positiveRegexes.some((rx) => rx.test(combined));
    if (!hasPositive) {
      return false;
    }
  }

  return true;
}

function scoreArticle(article, topic, matchers) {
  const headline = article.headline || '';
  const text = `${headline} ${article.standfirst || ''}`;
  let score = 0;

  // Positive signal score
  let positiveHits = 0;
  for (const rx of matchers.positiveRegexes) {
    if (rx.test(headline)) {
      score += 3;
      positiveHits++;
    } else if (rx.test(text)) {
      score += 1;
      positiveHits++;
    }
    if (positiveHits >= 5) break;
  }

  // Software Engineer value boost
  let seHits = 0;
  for (const rx of SE_VALUE_PATTERNS) {
    if (rx.test(headline)) {
      score += 3;
      seHits++;
    } else if (rx.test(text)) {
      score += 1;
      seHits++;
    }
    if (seHits >= 4) break;
  }

  // Strong bonus if matchedPerson appears right in the headline
  if (article.matchedPerson) {
    const rx = buildWordBoundaryRegex(article.matchedPerson);
    if (rx && rx.test(headline)) score += 6;
  }

  // Topic keyword match in headline
  for (const kw of (topic.keywords || []).slice(0, 15)) {
    const rx = buildWordBoundaryRegex(kw);
    if (rx && rx.test(headline)) {
      score += 2;
      break;
    }
  }

  // Editorial depth, direct publisher URL, & real photography bonus
  if (!article._isFallbackImage) score += 2;
  if (!article._isSynthesized) score += 2;
  if (article._isDirectEngineeringFeed) score += 4;
  if (article.sourceUrl && !article.sourceUrl.includes('news.google.com')) {
    score += article.sourceUrl.includes('msn.com') ? 2 : 8;
  }

  // Recency boost
  const ageHours = (Date.now() - new Date(article.publishedIso).getTime()) / 3600000;
  if (ageHours <= 24) score += 5;
  else if (ageHours <= 72) score += 4;
  else if (ageHours <= 168) score += 2;
  else if (ageHours <= 336) score += 1;

  // Slightly deprioritize noisy stock-ticker / press-wire style headlines
  if (/\b(share price|stocks to watch|target price|buy rating|brokerage|multibagger)\b/i.test(headline)) {
    score -= 6;
  }

  return score;
}

function buildGoogleNewsUrl(query, region = 'US', maxAgeDays = 7) {
  const isIndia = region === 'IN';
  const params = new URLSearchParams({
    q: applyMaxAgeWindow(query, maxAgeDays),
    hl: isIndia ? 'en-IN' : 'en-US',
    gl: isIndia ? 'IN' : 'US',
    ceid: isIndia ? 'IN:en' : 'US:en',
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}

function buildBingNewsUrl(query) {
  const params = new URLSearchParams({
    q: String(query || '').trim(),
    format: 'rss',
  });
  return `https://www.bing.com/news/search?${params.toString()}`;
}

function unwrapBingNewsLink(rawLink = '') {
  try {
    const parsed = new URL(String(rawLink || '').trim());
    if (
      parsed.hostname.toLowerCase().endsWith('bing.com') &&
      parsed.pathname.toLowerCase().includes('/news/apiclick')
    ) {
      const target = parsed.searchParams.get('url');
      if (target && /^https?:\/\//i.test(target)) {
        return target;
      }
    }
  } catch {
    // ignore
  }
  return String(rawLink || '').trim();
}

function deriveBingQueriesForTopic(topic) {
  const id = topic.id;
  if (id === 'india-politics') {
    return [
      'India digital infrastructure UPI',
      'India semiconductor AI mission',
    ];
  }
  if (id === 'tamil-nadu-politics') {
    return [
      'Tamil Nadu investment',
      'Tamil Nadu metro solar initiative',
    ];
  }
  if (id === 'ai') {
    return ['open source AI model release'];
  }
  if (id === 'tech-updates') {
    return ['Linux TypeScript Rust release'];
  }
  if (id === 'startup-stories') {
    return ['India startup funding raises'];
  }
  // Custom user-added topic: auto-derive simple Bing News query from label
  const cleanLabel = String(topic.label || '').trim();
  return cleanLabel ? [`${cleanLabel} launch release`] : [];
}

function buildFeedDescriptors(config, enabledTopics) {
  const descriptors = [];
  const maxAgeDays = config.maxAgeDays;

  for (const topic of enabledTopics) {
    if (topic.type === 'people') {
      const people = config.people;
      if (people.length === 0) continue;

      // Bing News RSS per configured person (returns direct publisher URLs for full-article reading)
      for (const person of people) {
        const isIndiaLeader = /vembu|pichai|nadella|narayana|nandan|mukesh|ambani|tata/i.test(person);
        descriptors.push({
          name: `Bing News · ${person}`,
          url: buildBingNewsUrl(`${person} tech AI`),
          topic,
          isGoogleNews: false,
          isBingNews: true,
          isDirectEngineeringFeed: false,
          region: isIndiaLeader ? 'INDIA / GLOBAL' : 'GLOBAL TECH',
        });
      }

      // Batch people in groups of up to 3 for Google News RSS coverage as well
      const batchSize = people.length <= 3 ? 1 : 3;
      for (let i = 0; i < people.length; i += batchSize) {
        const batch = people.slice(i, i + batchSize);
        const namesExpr = batch.map((p) => `"${p}"`).join(' OR ');
        const query = `(${namesExpr}) (AI OR software OR engineering OR launch OR keynote OR innovation OR research OR open source OR investment OR vision OR milestone)`;
        const batchHasIndiaLeader = batch.some((p) => /vembu|pichai|nadella|narayana|nandan|mukesh|ambani|tata/i.test(p));
        const region = batchHasIndiaLeader ? 'IN' : topic.region || 'US';

        descriptors.push({
          name: `Google News · ${batch.join(' & ')}`,
          url: buildGoogleNewsUrl(query, region, maxAgeDays),
          topic,
          isGoogleNews: true,
          isBingNews: false,
          isDirectEngineeringFeed: false,
          region: region === 'IN' ? 'INDIA / GLOBAL' : 'GLOBAL TECH',
        });
      }
      continue;
    }

    const topicRegionLabel =
      topic.id === 'tamil-nadu-politics'
        ? 'TAMIL NADU'
        : topic.region === 'IN'
          ? 'INDIA'
          : 'GLOBAL';

    // Bing News RSS queries (direct publisher URLs + excerpts for reliable full-article extraction)
    const bingQueries = deriveBingQueriesForTopic(topic);
    bingQueries.forEach((bq, idx) => {
      descriptors.push({
        name: `Bing News · ${topic.label}${bingQueries.length > 1 ? ` (${idx + 1})` : ''}`,
        url: buildBingNewsUrl(bq),
        topic,
        isGoogleNews: false,
        isBingNews: true,
        isDirectEngineeringFeed: false,
        region: topicRegionLabel,
      });
    });

    // Topic Google News queries
    const queries =
      topic.queries && topic.queries.length > 0
        ? topic.queries
        : deriveQueriesFromLabel(topic.label, maxAgeDays);
    queries.forEach((query, idx) => {
      descriptors.push({
        name: `Google News · ${topic.label}${queries.length > 1 ? ` (${idx + 1})` : ''}`,
        url: buildGoogleNewsUrl(query, topic.region, maxAgeDays),
        topic,
        isGoogleNews: true,
        isBingNews: false,
        isDirectEngineeringFeed: false,
        region: topicRegionLabel,
      });
    });

    // Optional direct RSS feeds configured for this topic
    for (const feedUrl of topic.feeds || []) {
      let hostLabel = feedUrl;
      try {
        hostLabel = new URL(feedUrl).hostname.replace(/^www\./, '');
      } catch {
        // ignore URL parse error
      }
      const isDedicatedEngineeringBlog = /(huggingface\.co|github\.blog|aws\.amazon\.com|blog\.google|claude\.dev|uber\.com)$/i.test(hostLabel);
      const isUberBlog = /(^|\.)uber\.com$/i.test(hostLabel) && /\/blog\/?/i.test(feedUrl);
      descriptors.push({
        name: hostLabel,
        url: feedUrl,
        topic,
        isGoogleNews: false,
        isBingNews: false,
        isUberBlog,
        isDirectEngineeringFeed: isDedicatedEngineeringBlog,
        region:
          topic.id === 'tamil-nadu-politics'
            ? 'TAMIL NADU'
            : topic.region === 'IN'
              ? 'INDIA'
              : 'ENGINEERING',
      });
    }
  }

  return descriptors;
}

async function fetchWithRetry(url, options, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }
  throw lastErr;
}

async function runWithConcurrency(tasks, limit = 5) {
  const results = new Array(tasks.length);
  let nextIdx = 0;
  async function worker() {
    while (nextIdx < tasks.length) {
      const idx = nextIdx++;
      try {
        const value = await tasks[idx]();
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  }
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function parseUberBlogHtml(html = '', pageUrl = '') {
  try {
    const match = String(html).match(
      /<script[^>]*id="__LOCAL_REDUX_STATE_Newsroom_Article Feed Store_[^"]*"[^>]*>([\s\S]*?)<\/script>/i
    );
    if (!match || !match[1]) {
      return { channelTitle: 'Uber Blog', items: [] };
    }

    const decoded = decodeURIComponent(match[1].trim());
    const obj = JSON.parse(decoded);
    const categoriesMap = new Map(
      (obj?.listCategories?.newsroomCategories || []).map((c) => [c.ID, String(c.name || '').trim()])
    );
    const pages = obj?.relatedPages?.relatedPages || [];
    let baseOrigin = 'https://www.uber.com';
    try {
      baseOrigin = new URL(pageUrl).origin;
    } catch {
      // keep default
    }

    const items = pages
      .map((page) => {
        const title = String(page?.title || page?.ogTitle || '').trim();
        const rawUrl = String(page?.fullURL || '').trim();
        if (!title || !rawUrl) return null;

        let link = rawUrl;
        if (!/^https?:\/\//i.test(link)) {
          link = link.startsWith('/') ? `${baseOrigin}${link}` : `https://${link.replace(/^\/+/, '')}`;
        }

        const categoryNames = (page?.categoryIDs || [])
          .map((id) => categoriesMap.get(id))
          .filter(Boolean);
        const _isEngineering = categoryNames.some((n) =>
          /engineering|ai|ml|data|backend|security|mobile|web|infra|cloud|tech|open source|developer|platform/i.test(n)
        );

        const pubDate = page?.publishedAt || page?.updatedAt || '';
        const ogImage = String(page?.ogImageURL || '').trim();

        return {
          title,
          link,
          pubDate,
          description: '',
          'dc:creator': _isEngineering ? 'Uber Engineering' : 'Uber Blog',
          ...(ogImage ? { 'media:content': { '@_url': ogImage } } : {}),
          _isEngineering,
        };
      })
      .filter(Boolean);

    return { channelTitle: 'Uber Blog', items };
  } catch {
    return { channelTitle: 'Uber Blog', items: [] };
  }
}

async function fetchDescriptor(descriptor, config, matchers) {
  const res = await fetchWithRetry(descriptor.url, {
    headers: descriptor.isUberBlog
      ? {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      : {
          'User-Agent': 'Mozilla/5.0 (compatible; TheBrightsideNews/2.0; +https://thebrightside.news)',
          Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
  });

  const rawText = await res.text();
  let channelTitle;
  let items;
  if (descriptor.isUberBlog) {
    const parsedUber = parseUberBlogHtml(rawText, descriptor.url);
    channelTitle = parsedUber.channelTitle;
    items = parsedUber.items;
  } else {
    const parsed = parser.parse(rawText);
    const channel = parsed?.rss?.channel || parsed?.feed;
    const rawItems = channel?.item || channel?.entry || [];
    channelTitle = extractText(channel?.title);
    items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
  }

  const topic = descriptor.topic;
  const out = [];

  for (const item of items.slice(0, 24)) {
    const rawTitle =
      typeof item.title === 'object' ? item.title?.['#text'] || '' : item.title || '';
    if (!rawTitle) continue;

    let headline;
    let sourceName;
    if (descriptor.isGoogleNews) {
      const cleaned = cleanGoogleHeadlineAndSource(rawTitle, item.source);
      headline = cleaned.headline;
      sourceName = cleaned.sourceName;
    } else if (descriptor.isBingNews) {
      headline = stripHtml(rawTitle);
      sourceName =
        stripHtml(extractText(item['News:Source']) || extractText(item.source)) || 'Curated Desk';
    } else {
      headline = stripHtml(rawTitle);
      sourceName = cleanDirectFeedSourceName(channelTitle, descriptor.name);
    }

    if (!headline || headline.length < 14 || headline.length > 185) continue;
    if (BLOCKED_SOURCES.has(sourceName.toLowerCase())) continue;

    // Clean common trailing pipe/category noise like " | Trending" or broken cut-off fragments
    headline = headline.replace(/\s*\|\s*(Trending|Latest News|India News|Tech News|Business News)\s*$/i, '').trim();
    // Skip headlines that were hard-truncated mid-sentence by publisher RSS feeds (e.g. ending in ": The" or dangling 1-2 char stub)
    if (/:\s*(The|A|An|In|On|To|Of)$/i.test(headline)) continue;

    const rawLink =
      typeof item.link === 'object'
        ? item.link?.['@_href'] || item.link?.['#text'] || ''
        : String(item.link || '').trim();
    const link = descriptor.isBingNews ? unwrapBingNewsLink(decodeEntities(rawLink)) : rawLink;
    if (!link) continue;

    const contentEncoded = item['content:encoded'] || item.content || '';
    const rawDesc =
      typeof item.description === 'object'
        ? item.description?.['#text'] || ''
        : item.description || item.summary || '';

    const rawDescText = stripHtml(rawDesc)
      .replace(/The post .* appeared first on .*/i, '')
      .trim();

    const isDirectEngineeringItem = descriptor.isUberBlog
      ? Boolean(item._isEngineering)
      : descriptor.isDirectEngineeringFeed;

    // 1. Strict mood protection & positivity check
    if (
      !passesMoodProtection({
        headline,
        rawDescText,
        topic,
        config,
        matchers,
        isDirectEngineeringFeed: isDirectEngineeringItem,
      })
    ) {
      continue;
    }

    // 2. Strict topic / configured-person match (never leak off-criteria items)
    const matchText = descriptor.isGoogleNews
      ? `${headline} ${rawDescText}`
      : `${headline} ${rawDescText} ${stripHtml(contentEncoded).slice(0, 400)}`;
    const criteria = matchesTopicCriteria(topic, matchText, matchers.peopleMatchers);
    if (!criteria.matched && !isDirectEngineeringItem) {
      continue;
    }

    const pubDateRaw = extractText(item.pubDate) || extractText(item.published) || extractText(item.updated);
    if (!pubDateRaw) continue;
    const parsedDate = new Date(pubDateRaw);
    const publishedMs = parsedDate.getTime();
    if (Number.isNaN(publishedMs)) continue;

    // Strictly reject stories older than configured maxAgeDays
    const maxAgeMs = config.maxAgeDays * MS_PER_DAY;
    if (Date.now() - publishedMs > maxAgeMs) continue;

    const publishedIso = parsedDate.toISOString();

    // 3. Build clean standfirst & readable body paragraphs
    const redundant = descriptor.isGoogleNews || isRedundantDescription(rawDescText, headline, sourceName);
    let standfirst;
    let body;
    let isSynthesized = false;

    if (redundant) {
      const relatedSnippets = descriptor.isGoogleNews
        ? extractRelatedFromGoogleDesc(rawDesc, headline)
        : [];
      const synth = synthesizeEditorialCopy({
        headline,
        sourceName,
        topic,
        matchedPerson: criteria.matchedPerson,
        readerProfile: config.readerProfile,
        publishedIso,
        relatedSnippets,
      });
      standfirst = synth.standfirst;
      body = synth.body;
      isSynthesized = true;
    } else {
      const extractedParagraphs = extractCleanParagraphs(contentEncoded || rawDesc, rawDescText);
      if (extractedParagraphs.length === 0) {
        const synth = synthesizeEditorialCopy({
          headline,
          sourceName,
          topic,
          matchedPerson: criteria.matchedPerson,
          readerProfile: config.readerProfile,
          publishedIso,
          relatedSnippets: [],
        });
        standfirst = synth.standfirst;
        body = synth.body;
        isSynthesized = true;
      } else {
        standfirst = truncateAtWord(rawDescText || extractedParagraphs[0], 240);
        body = extractedParagraphs;
      }
    }

    const slug = createSlug(headline, link);
    const image = extractImage(item, `${contentEncoded} ${rawDesc}`, topic, slug);

    const authorExtracted = stripHtml(
      extractText(item['dc:creator']) || extractText(item.author)
    );
    const author =
      authorExtracted && !authorExtracted.includes('[object')
        ? authorExtracted
        : `${sourceName} Desk`;

    const kicker = criteria.matchedPerson
      ? `${criteria.matchedPerson} · ${sourceName}`
      : `${topic.label} · ${sourceName}`;

    const article = {
      id: slug,
      slug,
      category: topic.id,
      kicker,
      headline,
      standfirst,
      dateline: descriptor.region,
      author,
      sourceName,
      sourceUrl: link,
      publishedIso,
      readTimeMinutes: estimateReadTime(body),
      imageUrl: image.url,
      imageCaption: `${headline} — Reported via ${sourceName}.`,
      imageCredit: image.isFallback ? `${topic.label} Archive · via ${sourceName}` : `Source: ${sourceName}`,
      body,
      ...(criteria.matchedPerson ? { matchedPerson: criteria.matchedPerson } : {}),
      _isFallbackImage: image.isFallback,
      _isSynthesized: isSynthesized,
      _isDirectEngineeringFeed: isDirectEngineeringItem,
    };

    article._score = scoreArticle(article, topic, matchers);
    out.push(article);
  }

  return out;
}

function stripInternalFields(article) {
  const { _score, _isFallbackImage, _isSynthesized, _isDirectEngineeringFeed, ...publicArticle } = article;
  return publicArticle;
}

function compareNewestFirst(a, b) {
  const timeDiff = Date.parse(b.publishedIso) - Date.parse(a.publishedIso);
  if (timeDiff !== 0) return timeDiff;
  return (b._score || 0) - (a._score || 0);
}

function extractHeadlineTokens(headline) {
  return new Set(
    String(headline || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

function isNearDuplicateHeadline(tokensA, tokensB) {
  if (tokensA.size === 0 || tokensB.size === 0) return false;
  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++;
  }
  const minSize = Math.min(tokensA.size, tokensB.size);
  if (minSize >= 3 && overlap >= 3 && overlap / minSize >= 0.48) return true;
  const unionSize = tokensA.size + tokensB.size - overlap;
  return unionSize > 0 && overlap / unionSize >= 0.42;
}

export async function getAggregatedNews({
  forceRefresh = false,
  topic: requestedTopic = null,
  configOverride = null,
} = {}) {
  const config = loadNewsConfig(configOverride);
  const refreshIntervalMs = config.refreshIntervalMinutes * 60 * 1000;
  const enabledTopics = config.topics.filter((t) => t.enabled);
  const topicMeta = enabledTopics.map((t) => ({
    id: t.id,
    label: t.label,
    type: t.type,
  }));

  const cacheKey = config._meta.signature;
  const cachedEntry = cacheBySignature.get(cacheKey);
  const now = Date.now();

  const maxAgeMs = config.maxAgeDays * MS_PER_DAY;

  if (!forceRefresh && !config._meta.isOverride && cachedEntry && now - cachedEntry.fetchedAt < refreshIntervalMs) {
    const base = cachedEntry.data;
    const freshArticles = base.articles
      .filter((a) => {
        const publishedMs = Date.parse(a.publishedIso);
        return !Number.isNaN(publishedMs) && now - publishedMs <= maxAgeMs;
      })
      .sort(compareNewestFirst);
    if (requestedTopic && requestedTopic !== 'all') {
      const filtered = freshArticles
        .filter((a) => a.category === requestedTopic)
        .slice(0, config.maxArticles);
      return {
        ...base,
        maxAgeDays: config.maxAgeDays,
        totalCount: filtered.length,
        articles: filtered,
        cached: true,
      };
    }
    return {
      ...base,
      maxAgeDays: config.maxAgeDays,
      totalCount: freshArticles.length,
      articles: freshArticles,
      cached: true,
    };
  }

  const matchers = compileSentimentMatchers(config);
  const descriptors = buildFeedDescriptors(config, enabledTopics);
  const results = await runWithConcurrency(
    descriptors.map((desc) => () => fetchDescriptor(desc, config, matchers)),
    6
  );

  const activeSourcesSet = new Set();
  const failedSources = [];
  let allArticles = [];

  results.forEach((result, idx) => {
    const desc = descriptors[idx];
    if (result.status === 'fulfilled' && result.value.length > 0) {
      activeSourcesSet.add(desc.name);
      allArticles = allArticles.concat(result.value);
    } else {
      failedSources.push({
        name: desc.name,
        reason: result.status === 'rejected' ? result.reason?.message || 'Fetch error' : 'No matching positive items',
      });
    }
  });

  // Deduplicate by normalized headline & sourceUrl, keeping highest-scored version
  allArticles.sort((a, b) => {
    if (b._score !== a._score) return b._score - a._score;
    return new Date(b.publishedIso).getTime() - new Date(a.publishedIso).getTime();
  });

  const seenHeadlines = new Set();
  const seenUrls = new Set();
  const keptTokenSets = [];
  const deduped = [];
  for (const art of allArticles) {
    const hKey = art.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 56);
    const uKey = art.sourceUrl.split('?')[0].toLowerCase();
    if (seenHeadlines.has(hKey) || seenUrls.has(uKey)) continue;

    const tokens = extractHeadlineTokens(art.headline);
    if (keptTokenSets.some((existing) => isNearDuplicateHeadline(tokens, existing))) {
      continue;
    }

    seenHeadlines.add(hKey);
    seenUrls.add(uKey);
    keptTokenSets.push(tokens);
    deduped.push(art);
  }

  // Group by enabled topic order, enforcing max 2 items per publisher per topic for variety
  const byTopic = new Map();
  const sourceCountByTopic = new Map();
  for (const t of enabledTopics) {
    byTopic.set(t.id, []);
    sourceCountByTopic.set(t.id, new Map());
  }
  for (const art of deduped) {
    if (!byTopic.has(art.category)) continue;
    const srcCounts = sourceCountByTopic.get(art.category);
    const srcKey = (art.sourceName || '').toLowerCase();
    const currentCount = srcCounts.get(srcKey) || 0;
    if (currentCount >= 2) continue;
    srcCounts.set(srcKey, currentCount + 1);
    byTopic.get(art.category).push(art);
  }

  // Sort each topic queue newest-first (ties broken by editorial score) so fresh stories aren't crowded out,
  // while diversifying the 'people' queue across configured leaders.
  for (const t of enabledTopics) {
    const queue = byTopic.get(t.id) || [];
    if (t.type !== 'people') {
      queue.sort(compareNewestFirst);
      byTopic.set(t.id, queue);
      continue;
    }

    const byPerson = new Map();
    for (const art of queue) {
      const pKey = art.matchedPerson || 'other';
      if (!byPerson.has(pKey)) byPerson.set(pKey, []);
      byPerson.get(pKey).push(art);
    }
    const personQueues = Array.from(byPerson.values())
      .map((pq) => pq.sort(compareNewestFirst))
      .sort((a, b) => compareNewestFirst(a[0], b[0]));

    const diversified = [];
    let added = true;
    while (added) {
      added = false;
      for (const pq of personQueues) {
        if (pq.length > 0) {
          diversified.push(pq.shift());
          added = true;
        }
      }
    }
    byTopic.set(t.id, diversified);
  }

  // Round-robin interleave across all enabled topics up to config.maxArticles so every topic is represented,
  // then sort strictly newest-first (ties broken by _score descending) so the latest stories always appear at the top.
  const selected = [];
  const topicQueues = enabledTopics.map((t) => {
    const q = byTopic.get(t.id) || [];
    return t.maxArticles ? q.slice(0, t.maxArticles) : [...q];
  });
  let added = true;
  while (added && selected.length < config.maxArticles) {
    added = false;
    for (const q of topicQueues) {
      if (selected.length >= config.maxArticles) break;
      if (q.length > 0) {
        selected.push(q.shift());
        added = true;
      }
    }
  }

  selected.sort(compareNewestFirst);

  const topicById = new Map(enabledTopics.map((t) => [t.id, t]));
  const fallbackCounterByTopic = new Map();
  const finalArticles = selected.slice(0, config.maxArticles).map((art) => {
    // Rotate fallback thumbnails sequentially per topic in final display order so adjacent cards never repeat
    if (art._isFallbackImage) {
      const topicObj = topicById.get(art.category);
      if (topicObj) {
        const pool = getFallbackPool(topicObj);
        const idx = fallbackCounterByTopic.get(art.category) || 0;
        fallbackCounterByTopic.set(art.category, idx + 1);
        art.imageUrl = pool[idx % pool.length];
      }
    }
    return stripInternalFields(art);
  });
  const fetchedAt = Date.now();
  const payload = {
    fetchedAt: new Date(fetchedAt).toISOString(),
    nextRefreshAt: new Date(fetchedAt + refreshIntervalMs).toISOString(),
    refreshIntervalMinutes: config.refreshIntervalMinutes,
    maxArticles: config.maxArticles,
    maxAgeDays: config.maxAgeDays,
    totalCount: finalArticles.length,
    readerProfile: config.readerProfile,
    topics: topicMeta,
    people: config.people,
    activeSources: Array.from(activeSourcesSet),
    failedSources,
    articles: finalArticles,
  };

  if (!config._meta.isOverride && finalArticles.length > 0) {
    // Keep cache lean (only retain latest config signature)
    cacheBySignature.clear();
    cacheBySignature.set(cacheKey, { data: payload, fetchedAt });
  }

  if (requestedTopic && requestedTopic !== 'all') {
    const filtered = finalArticles
      .filter((a) => a.category === requestedTopic)
      .sort(compareNewestFirst)
      .slice(0, config.maxArticles);
    return {
      ...payload,
      totalCount: filtered.length,
      articles: filtered,
      cached: false,
    };
  }

  return {
    ...payload,
    cached: false,
  };
}
