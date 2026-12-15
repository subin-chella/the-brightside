import dns from 'node:dns/promises';
import net from 'node:net';
import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';

const CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes
const MAX_CACHE_ENTRIES = 100;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 3 * 1024 * 1024; // 3 MB cap

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// In-memory LRU-ish cache for successfully extracted articles
const articleCache = new Map();

export class InvalidUrlError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidUrlError';
    this.statusCode = 400;
  }
}

function normalizeCacheKey(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return String(rawUrl || '').trim();
  }
}

function getCachedArticle(key) {
  const entry = articleCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    articleCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedArticle(key, data) {
  if (articleCache.has(key)) {
    articleCache.delete(key);
  }
  while (articleCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = articleCache.keys().next().value;
    if (oldestKey !== undefined) {
      articleCache.delete(oldestKey);
    } else {
      break;
    }
  }
  articleCache.set(key, { data, cachedAt: Date.now() });
}

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrReservedIpv6(rawIp) {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (ip === '::' || ip === '::1') return true;

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice(7);
    if (net.isIPv4(tail)) {
      return isPrivateOrReservedIpv4(tail);
    }
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrReservedIpv4(ipv4);
    }
  }

  // Unique local fc00::/7 (fc.. or fd..)
  if (/^f[cd][0-9a-f]{2}:/.test(ip) || ip.startsWith('fc') || ip.startsWith('fd')) {
    return true;
  }
  // Link-local fe80::/10 (fe80..febf)
  if (/^fe[89ab][0-9a-f]:/.test(ip)) {
    return true;
  }
  // Multicast ff00::/8
  if (ip.startsWith('ff')) {
    return true;
  }

  return false;
}

function isPrivateOrReservedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIpv4(ip);
  if (version === 6) return isPrivateOrReservedIpv6(ip);
  return true;
}

export async function validatePublicUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new InvalidUrlError('Missing or invalid article URL.');
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new InvalidUrlError('Malformed article URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new InvalidUrlError('Only http and https URLs are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new InvalidUrlError('URLs with embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname) {
    throw new InvalidUrlError('URL hostname is required.');
  }

  // Reject local hostnames and internal suffixes
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.home.arpa') ||
    hostname === 'ip6-localhost' ||
    hostname === 'ip6-loopback'
  ) {
    throw new InvalidUrlError('Local and internal hostnames are not allowed.');
  }

  // Strip IPv6 brackets if present
  const bareHost = hostname.startsWith('[') && hostname.endsWith(']')
    ? hostname.slice(1, -1)
    : hostname;

  // Reject numeric/octal/hex obfuscated IP hostnames (e.g. 2130706433 or 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(bareHost)) {
    throw new InvalidUrlError('Numeric IP hostnames are not allowed.');
  }

  const literalVersion = net.isIP(bareHost);
  if (literalVersion !== 0) {
    if (isPrivateOrReservedIp(bareHost)) {
      throw new InvalidUrlError('Private, loopback, and reserved IP addresses are not allowed.');
    }
    return parsed.toString();
  }

  // Require at least one dot in public domain names
  if (!bareHost.includes('.')) {
    throw new InvalidUrlError('Non-public hostnames are not allowed.');
  }

  // DNS resolution check to prevent DNS-rebinding / private-IP aliases
  let records;
  try {
    records = await dns.lookup(bareHost, { all: true });
  } catch {
    throw new InvalidUrlError('Unable to resolve article hostname.');
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new InvalidUrlError('Unable to resolve article hostname.');
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new InvalidUrlError('Resolved IP address is private or reserved.');
    }
  }

  return parsed.toString();
}

async function safeFetch(startUrl, options = {}, maxRedirects = 5) {
  let currentUrl = await validatePublicUrl(startUrl);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetch(currentUrl, {
      ...options,
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return { res, finalUrl: currentUrl };
      }
      // Cancel body stream before following redirect
      await res.body?.cancel?.().catch(() => {});
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validatePublicUrl(nextUrl);
      continue;
    }

    return { res, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects');
}

async function readTextCapped(res, maxBytes = MAX_HTML_BYTES) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const txt = await res.text();
    return txt.slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          const allowed = value.byteLength - (total - maxBytes);
          if (allowed > 0) chunks.push(value.subarray(0, allowed));
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(Math.min(total, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(combined);
}

function tryDecodeLegacyGoogleNewsId(articleId) {
  try {
    const b64 = articleId.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const buf = Buffer.from(b64 + pad, 'base64');
    const str = buf.toString('latin1');
    // Modern encrypted IDs contain AU_yqL and cannot be decoded directly
    if (str.includes('AU_yqL')) return null;

    const match = str.match(/https?:\/\/[^\x00-\x1f\x7f-\xff\s"'<>]+/);
    if (match && match[0]) {
      const candidate = match[0].replace(/[\x00-\x1f]+.*$/, '');
      const parsed = new URL(candidate);
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        !parsed.hostname.endsWith('google.com')
      ) {
        return parsed.toString();
      }
    }
  } catch {
    // Fall through to network resolution
  }
  return null;
}

function unwrapBingNewsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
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
  return null;
}

function isGoogleOwnedHost(hostname = '') {
  const h = hostname.toLowerCase();
  return h === 'google.com' || h.endsWith('.google.com');
}

async function resolveGoogleNewsUrl(rawUrl) {
  const bingTarget = unwrapBingNewsUrl(rawUrl);
  if (bingTarget) {
    return { ok: true, resolvedUrl: bingTarget };
  }

  const parsed = new URL(rawUrl);
  if (parsed.hostname.toLowerCase() !== 'news.google.com') {
    return { ok: true, resolvedUrl: rawUrl };
  }

  const pathMatch = parsed.pathname.match(/\/(?:rss\/)?articles\/([^/?#]+)/);
  if (!pathMatch || !pathMatch[1]) {
    return { ok: true, resolvedUrl: rawUrl };
  }

  const articleId = pathMatch[1];

  // 1. Legacy base64-embedded URLs resolve instantly with zero extra requests
  const legacyUrl = tryDecodeLegacyGoogleNewsId(articleId);
  if (legacyUrl) {
    return { ok: true, resolvedUrl: legacyUrl };
  }

  // 2. Fetch the standard Google News article page (/articles/<id>) for redirect or batchexecute params
  const articlePageUrl = `https://news.google.com/articles/${encodeURIComponent(articleId)}?hl=en-US&gl=US&ceid=US:en`;
  let pageRes;
  let finalPageUrl;
  try {
    const fetched = await safeFetch(articlePageUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    pageRes = fetched.res;
    finalPageUrl = fetched.finalUrl;
  } catch (err) {
    if (err instanceof InvalidUrlError) throw err;
    return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
  }

  // If Google redirected straight to the publisher (never treat google.com/sorry or consent as publisher!)
  const finalPageHost = new URL(finalPageUrl).hostname.toLowerCase();
  if (!isGoogleOwnedHost(finalPageHost)) {
    await pageRes.body?.cancel?.().catch(() => {});
    return { ok: true, resolvedUrl: finalPageUrl };
  }

  if (finalPageUrl.includes('/sorry/') || finalPageHost === 'consent.google.com') {
    await pageRes.body?.cancel?.().catch(() => {});
    return { ok: false, reason: 'blocked', resolvedUrl: rawUrl };
  }

  if (pageRes.status === 401 || pageRes.status === 403 || pageRes.status === 429) {
    await pageRes.body?.cancel?.().catch(() => {});
    return { ok: false, reason: 'blocked', resolvedUrl: rawUrl };
  }

  if (!pageRes.ok) {
    await pageRes.body?.cancel?.().catch(() => {});
    return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
  }

  const html = await readTextCapped(pageRes);
  const sgMatch = html.match(/data-n-a-sg="([^"]+)"/);
  const tsMatch = html.match(/data-n-a-ts="([^"]+)"/);
  const idMatch = html.match(/data-n-a-id="([^"]+)"/);

  if (!sgMatch || !tsMatch) {
    return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
  }

  const sg = sgMatch[1];
  const ts = tsMatch[1];
  const dataId = idMatch ? idMatch[1] : articleId;

  const innerPayload = JSON.stringify([
    'garturlreq',
    [
      ['X', 'X', ['X', 'X'], null, null, 1, 1, 'US:en', null, 1, null, null, null, null, null, 0, 1],
      'X',
      'X',
      1,
      [1, 1, 1],
      1,
      1,
      null,
      0,
      0,
      null,
      0,
    ],
    dataId,
    Number(ts),
    sg,
  ]);
  const fReq = JSON.stringify([[['Fbv4je', innerPayload]]]);

  let batchRes;
  try {
    const batchFetch = await safeFetch('https://news.google.com/_/DotsSplashUi/data/batchexecute', {
      method: 'POST',
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        Referer: 'https://news.google.com/',
      },
      body: `f.req=${encodeURIComponent(fReq)}`,
    });
    batchRes = batchFetch.res;
  } catch (err) {
    if (err instanceof InvalidUrlError) throw err;
    return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
  }

  if (batchRes.status === 401 || batchRes.status === 403 || batchRes.status === 429) {
    await batchRes.body?.cancel?.().catch(() => {});
    return { ok: false, reason: 'blocked', resolvedUrl: rawUrl };
  }

  if (!batchRes.ok) {
    await batchRes.body?.cancel?.().catch(() => {});
    return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
  }

  const batchText = await readTextCapped(batchRes, 512 * 1024);
  const gartMatch = batchText.match(/\["garturlres","(https?:\\\/\\\/[^"]+)"/);
  if (gartMatch && gartMatch[1]) {
    try {
      const decoded = JSON.parse(`"${gartMatch[1]}"`);
      return { ok: true, resolvedUrl: decoded };
    } catch {
      // fall through
    }
  }

  // Fallback JSON line parsing for batchexecute response
  for (const line of batchText.split('\n')) {
    if (!line.includes('garturlres')) continue;
    try {
      const outer = JSON.parse(line);
      const innerStr = outer?.[0]?.[2];
      if (typeof innerStr === 'string') {
        const inner = JSON.parse(innerStr);
        if (typeof inner?.[1] === 'string' && /^https?:\/\//i.test(inner[1])) {
          return { ok: true, resolvedUrl: inner[1] };
        }
      }
    } catch {
      // try next line
    }
  }

  return { ok: false, reason: 'unavailable', resolvedUrl: rawUrl };
}

function isBadImageUrl(url = '') {
  const lower = String(url).toLowerCase();
  return (
    !lower.startsWith('http') ||
    lower.includes('gravatar.com') ||
    lower.includes('news.google.com') ||
    lower.includes('gstatic.com') ||
    lower.includes('pixel') ||
    lower.includes('1x1') ||
    lower.includes('logo') ||
    lower.includes('icon') ||
    lower.includes('favicon') ||
    lower.includes('avatar') ||
    lower.includes('badge') ||
    lower.includes('sprite') ||
    lower.includes('placeholder') ||
    lower.endsWith('.svg') ||
    lower.endsWith('.ico')
  );
}

function resolveMaybeRelativeUrl(candidate, baseUrl) {
  if (!candidate || typeof candidate !== 'string') return null;
  try {
    const resolved = new URL(candidate.trim(), baseUrl).toString();
    return isBadImageUrl(resolved) ? null : resolved;
  } catch {
    return null;
  }
}

function cleanText(text = '') {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const BOILERPLATE_PATTERNS = [
  /^(also read|read also|read more|see also|related|recommended|trending now|more from|watch also)\s*[:|-]/i,
  /^(share this|follow us|join our (whatsapp|telegram)|download our app|get the latest)/i,
  /\b(subscribe to our newsletter|sign up for our|enter your email address|manage your newsletter|daily briefing in your inbox)\b/i,
  /\b(we use cookies|accept all cookies|cookie settings|cookie policy|privacy policy|terms of service|terms of use)\b/i,
  /^(copyright|©)\s*\d{4}/i,
  /\ball rights reserved\.?$/i,
  /^(advertisement|sponsored|promoted content|story continues below|continue reading below)$/i,
  /^(click here to|tap here to|comments are closed|leave a comment|view comments)$/i,
  /^(image credit|photo credit|file photo|representational image)\s*[:|-]?/i,
  /^(published|updated|last updated|posted on)\s*[:|-]?\s*\w+\s+\d{1,2},?\s+\d{4}/i,
];

function isBoilerplateLine(text) {
  const cleaned = cleanText(text);
  if (!cleaned) return true;
  if (cleaned.length < 3) return true;
  for (const rx of BOILERPLATE_PATTERNS) {
    if (rx.test(cleaned)) return true;
  }
  return false;
}

const CHALLENGE_HTML_PATTERNS = [
  /<title[^>]*>\s*(just a moment|attention required|access denied|verify you are human|are you a robot|security check|ddos-guard|bot protection)/i,
  /\b(cf-challenge|cf-turnstile|challenges\.cloudflare\.com\/turnstile|h-captcha|g-recaptcha|perimeterx|px-captcha|_cf_chl_opt)\b/i,
  /\b(checking your browser before accessing|enable javascript and cookies to continue|please verify you are a human|unusual traffic from your computer network)\b/i,
];

const PAYWALL_PATTERNS = [
  /\b(this article is for subscribers only|already a subscriber\??\s*sign in|subscribe to continue reading|subscribe to read the full|sign in to read the full|become a member to read|unlock this article|free articles remaining|reached your article limit|premium content\.?\s*subscribe)\b/i,
];

function detectAccessBarrier(html, extractedTextLength) {
  const sample = String(html || '').slice(0, 50_000);
  if (extractedTextLength < 450) {
    for (const rx of CHALLENGE_HTML_PATTERNS) {
      if (rx.test(sample)) return 'blocked';
    }
  }
  if (extractedTextLength < 500) {
    for (const rx of PAYWALL_PATTERNS) {
      if (rx.test(sample)) return 'paywall';
    }
  }
  return null;
}

function extractMetaContent(doc, selectors) {
  for (const sel of selectors) {
    const el = doc.querySelector(sel);
    const val = el?.getAttribute?.('content') || el?.textContent || '';
    const cleaned = cleanText(val);
    if (cleaned) return cleaned;
  }
  return null;
}

function extractJsonLdArticle(doc) {
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  const candidates = [];

  function collect(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collect(item);
      return;
    }
    if (Array.isArray(node['@graph'])) {
      collect(node['@graph']);
    }
    const typeVal = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
    if (
      /article|newsarticle|blogposting|reportage|techarticle/i.test(typeVal) ||
      typeof node.articleBody === 'string'
    ) {
      candidates.push(node);
    }
  }

  for (const script of scripts) {
    const raw = script.textContent || '';
    if (!raw.trim()) continue;
    try {
      collect(JSON.parse(raw));
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  if (candidates.length === 0) return null;

  // Prefer the candidate with the longest articleBody
  candidates.sort((a, b) => String(b.articleBody || '').length - String(a.articleBody || '').length);
  const best = candidates[0];

  let author = null;
  if (typeof best.author === 'string') {
    author = cleanText(best.author);
  } else if (Array.isArray(best.author)) {
    author = cleanText(best.author.map((a) => (typeof a === 'string' ? a : a?.name || '')).filter(Boolean).join(', '));
  } else if (best.author && typeof best.author === 'object') {
    author = cleanText(best.author.name || '');
  }

  let image = null;
  if (typeof best.image === 'string') {
    image = best.image;
  } else if (Array.isArray(best.image)) {
    const first = best.image[0];
    image = typeof first === 'string' ? first : first?.url || null;
  } else if (best.image && typeof best.image === 'object') {
    image = best.image.url || null;
  }

  const siteName =
    typeof best.publisher === 'string'
      ? cleanText(best.publisher)
      : cleanText(best.publisher?.name || '');

  return {
    headline: cleanText(best.headline || best.name || ''),
    articleBody: typeof best.articleBody === 'string' ? best.articleBody : '',
    description: cleanText(best.description || ''),
    author: author || null,
    siteName: siteName || null,
    image: image || null,
  };
}

function splitPlainTextIntoParagraphs(rawText) {
  const normalized = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .trim();
  if (!normalized) return [];

  // 1. Try splitting on blank lines or newlines first
  const rawChunks = normalized
    .split(/\n{2,}|\n/)
    .map((p) => cleanText(p))
    .filter((p) => p.length >= 30 && !isBoilerplateLine(p));

  if (rawChunks.length >= 2) {
    return rawChunks;
  }

  // 2. If JSON-LD articleBody is one long wall of text, split neatly into 3-sentence paragraphs
  const single = cleanText(normalized);
  if (single.length < 40) return [];
  const sentences = single.match(/[^.!?]+[.!?]+(?:\s+|$)/g) || [single];
  const paragraphs = [];
  let bucket = [];
  let bucketLen = 0;

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    bucket.push(trimmed);
    bucketLen += trimmed.length;
    if (bucket.length >= 3 || bucketLen >= 340) {
      const para = bucket.join(' ');
      if (!isBoilerplateLine(para)) paragraphs.push(para);
      bucket = [];
      bucketLen = 0;
    }
  }
  if (bucket.length > 0) {
    const para = bucket.join(' ');
    if (para.length >= 30 && !isBoilerplateLine(para)) paragraphs.push(para);
  }
  return paragraphs;
}

function extractBlocksFromReadabilityHtml(contentHtml, articleTitle = '') {
  if (!contentHtml) return [];
  const { document } = parseHTML(`<!doctype html><html><body><main id="root">${contentHtml}</main></body></html>`);
  const root = document.getElementById('root');
  if (!root) return [];

  const blocks = [];
  const normTitle = cleanText(articleTitle).toLowerCase();

  function pushBlock(block) {
    if (!block) return;
    const prev = blocks[blocks.length - 1];
    if (prev && prev.type === block.type) {
      if (block.type === 'list' && JSON.stringify(prev.items) === JSON.stringify(block.items)) return;
      if (block.text && prev.text === block.text) return;
    }
    blocks.push(block);
  }

  function hasBlockChildren(el) {
    for (const child of el.children || []) {
      const tag = child.tagName?.toLowerCase();
      if (
        tag === 'p' ||
        tag === 'div' ||
        tag === 'section' ||
        tag === 'article' ||
        tag === 'blockquote' ||
        tag === 'ul' ||
        tag === 'ol' ||
        /^h[1-6]$/.test(tag)
      ) {
        return true;
      }
    }
    return false;
  }

  function walk(node) {
    if (!node || !node.children) return;

    for (const el of node.children) {
      const tag = el.tagName?.toLowerCase();
      if (!tag) continue;
      if (
        tag === 'script' ||
        tag === 'style' ||
        tag === 'noscript' ||
        tag === 'nav' ||
        tag === 'aside' ||
        tag === 'footer' ||
        tag === 'form' ||
        tag === 'button' ||
        tag === 'figure' ||
        tag === 'figcaption' ||
        tag === 'svg' ||
        tag === 'iframe'
      ) {
        continue;
      }

      if (/^h[1-6]$/.test(tag)) {
        const text = cleanText(el.textContent || '');
        if (
          text.length >= 4 &&
          text.length <= 200 &&
          text.toLowerCase() !== normTitle &&
          !isBoilerplateLine(text)
        ) {
          pushBlock({ type: 'heading', text });
        }
        continue;
      }

      if (tag === 'blockquote') {
        const text = cleanText(el.textContent || '');
        if (text.length >= 20 && !isBoilerplateLine(text)) {
          pushBlock({ type: 'quote', text });
        }
        continue;
      }

      if (tag === 'ul' || tag === 'ol') {
        const items = [];
        for (const li of el.children || []) {
          if (li.tagName?.toLowerCase() !== 'li') continue;
          const text = cleanText(li.textContent || '');
          if (text.length >= 8 && !isBoilerplateLine(text)) {
            items.push(text);
          }
        }
        if (items.length > 0) {
          pushBlock({ type: 'list', items: items.slice(0, 25) });
        }
        continue;
      }

      if (tag === 'p') {
        const text = cleanText(el.textContent || '');
        if (text.length >= 25 && !isBoilerplateLine(text)) {
          pushBlock({ type: 'paragraph', text });
        }
        continue;
      }

      if (tag === 'pre') {
        const text = cleanText(el.textContent || '');
        if (text.length >= 25 && text.length <= 1200) {
          pushBlock({ type: 'paragraph', text });
        }
        continue;
      }

      if (hasBlockChildren(el)) {
        walk(el);
      } else if (tag === 'div' || tag === 'section' || tag === 'article') {
        const text = cleanText(el.textContent || '');
        if (text.length >= 50 && !isBoilerplateLine(text)) {
          pushBlock({ type: 'paragraph', text });
        }
      }
    }
  }

  walk(root);

  // Drop trailing orphan heading if nothing follows it
  while (blocks.length > 0 && blocks[blocks.length - 1].type === 'heading') {
    blocks.pop();
  }

  return blocks.slice(0, 80);
}

function collectParagraphsFromBlocks(blocks) {
  const out = [];
  for (const b of blocks) {
    if (b.type === 'paragraph' || b.type === 'quote') {
      out.push(b.text);
    } else if (b.type === 'list' && Array.isArray(b.items)) {
      out.push(b.items.join(' · '));
    }
  }
  return out;
}

function computeWordStats(blocks) {
  const allText = blocks
    .map((b) => (b.type === 'list' ? (b.items || []).join(' ') : b.text || ''))
    .join(' ');
  const words = allText.split(/\s+/).filter(Boolean).length;
  const chars = allText.length;
  const readTimeMinutes = Math.max(1, Math.min(25, Math.round(words / 210)));
  return { wordCount: words, charCount: chars, readTimeMinutes };
}

export async function fetchFullArticle({ url, title = '', forceRefresh = false } = {}) {
  const validatedInputUrl = await validatePublicUrl(url);
  const cacheKey = normalizeCacheKey(validatedInputUrl);

  if (!forceRefresh) {
    const cached = getCachedArticle(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  // 1. Resolve Google News wrapper URLs to the real publisher URL
  const resolution = await resolveGoogleNewsUrl(validatedInputUrl);
  if (!resolution.ok) {
    return {
      ok: false,
      reason: resolution.reason || 'unavailable',
      resolvedUrl: resolution.resolvedUrl || validatedInputUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  // Re-run SSRF validation on the resolved publisher URL before fetching
  const publisherUrl = await validatePublicUrl(resolution.resolvedUrl);

  // 2. Fetch the publisher page
  let res;
  let finalUrl = publisherUrl;
  try {
    const fetched = await safeFetch(publisherUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    res = fetched.res;
    finalUrl = fetched.finalUrl;
  } catch (err) {
    if (err instanceof InvalidUrlError) throw err;
    return {
      ok: false,
      reason: 'unavailable',
      resolvedUrl: publisherUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  // Respect HTTP access controls — never bypass paywalls or anti-bot walls
  if (res.status === 402) {
    await res.body?.cancel?.().catch(() => {});
    return {
      ok: false,
      reason: 'paywall',
      resolvedUrl: finalUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  if (res.status === 401 || res.status === 403 || res.status === 429 || res.status === 451) {
    await res.body?.cancel?.().catch(() => {});
    return {
      ok: false,
      reason: 'blocked',
      resolvedUrl: finalUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  if (!res.ok) {
    await res.body?.cancel?.().catch(() => {});
    return {
      ok: false,
      reason: 'unavailable',
      resolvedUrl: finalUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
    await res.body?.cancel?.().catch(() => {});
    return {
      ok: false,
      reason: 'unavailable',
      resolvedUrl: finalUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  const html = await readTextCapped(res);
  if (!html || html.trim().length < 100) {
    return {
      ok: false,
      reason: 'unavailable',
      resolvedUrl: finalUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  // 3. Extract metadata & JSON-LD from an untouched DOM
  const { document: metaDoc } = parseHTML(html);
  const jsonLd = extractJsonLdArticle(metaDoc);

  const ogImage = extractMetaContent(metaDoc, [
    'meta[property="og:image"]',
    'meta[property="og:image:secure_url"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
  ]);
  const imageUrl =
    resolveMaybeRelativeUrl(ogImage, finalUrl) ||
    resolveMaybeRelativeUrl(jsonLd?.image, finalUrl) ||
    null;

  const metaSiteName =
    extractMetaContent(metaDoc, [
      'meta[property="og:site_name"]',
      'meta[name="application-name"]',
    ]) || jsonLd?.siteName || null;

  const metaByline =
    extractMetaContent(metaDoc, ['meta[name="author"]', 'meta[property="article:author"]']) ||
    jsonLd?.author ||
    null;

  const metaDescription =
    extractMetaContent(metaDoc, [
      'meta[property="og:description"]',
      'meta[name="description"]',
    ]) || jsonLd?.description || null;

  const metaTitle =
    extractMetaContent(metaDoc, ['meta[property="og:title"]', 'title']) ||
    jsonLd?.headline ||
    title ||
    '';

  // 4. Parse with Mozilla Readability on a fresh DOM
  let parsed = null;
  try {
    const { document: readDoc } = parseHTML(html);
    // Attach base URI hint if supported
    const reader = new Readability(readDoc, { charThreshold: 120 });
    parsed = reader.parse();
  } catch {
    parsed = null;
  }

  const resolvedTitle = cleanText(parsed?.title || metaTitle || title);
  let blocks = extractBlocksFromReadabilityHtml(parsed?.content || '', resolvedTitle);
  let paragraphs = collectParagraphsFromBlocks(blocks);
  let stats = computeWordStats(blocks);

  // 5. Fallback to JSON-LD articleBody when Readability yields fewer than 2 paragraphs
  let paragraphBlocksCount = blocks.filter((b) => b.type === 'paragraph').length;
  if ((paragraphBlocksCount < 2 || stats.charCount < 350) && jsonLd?.articleBody) {
    const ldParagraphs = splitPlainTextIntoParagraphs(jsonLd.articleBody);
    const ldCharCount = ldParagraphs.join(' ').length;
    if (ldParagraphs.length >= 2 && ldCharCount > stats.charCount) {
      blocks = ldParagraphs.map((text) => ({ type: 'paragraph', text }));
      paragraphs = ldParagraphs;
      stats = computeWordStats(blocks);
      paragraphBlocksCount = blocks.length;
    }
  }

  // 5b. Semantic <article>/<main> paragraph fallback for custom-element blogs where Readability is sparse
  if (paragraphBlocksCount < 2 || stats.charCount < 350) {
    const container = metaDoc.querySelector('article') || metaDoc.querySelector('main');
    if (container) {
      const domBlocks = extractBlocksFromReadabilityHtml(container.innerHTML || '', resolvedTitle);
      const domStats = computeWordStats(domBlocks);
      if (domBlocks.filter((b) => b.type === 'paragraph').length >= 2 && domStats.charCount > stats.charCount) {
        blocks = domBlocks;
        paragraphs = collectParagraphsFromBlocks(domBlocks);
        stats = domStats;
        paragraphBlocksCount = blocks.filter((b) => b.type === 'paragraph').length;
      }
    }
  }

  // 6. Check for anti-bot challenge or paywall shells
  const barrier = detectAccessBarrier(html, stats.charCount);
  if (barrier && (stats.charCount < 450 || paragraphBlocksCount < 2)) {
    return {
      ok: false,
      reason: barrier,
      resolvedUrl: finalUrl,
      title: resolvedTitle || undefined,
      byline: cleanText(parsed?.byline || metaByline || '') || undefined,
      siteName: cleanText(parsed?.siteName || metaSiteName || '') || undefined,
      excerpt: cleanText(parsed?.excerpt || metaDescription || '') || undefined,
      imageUrl,
      blocks: [],
      paragraphs: [],
      cached: false,
    };
  }

  const finalByline = cleanText(parsed?.byline || metaByline || '') || undefined;
  const finalSiteName =
    cleanText(parsed?.siteName || metaSiteName || '') ||
    new URL(finalUrl).hostname.replace(/^www\./, '');
  const finalExcerpt = cleanText(parsed?.excerpt || metaDescription || paragraphs[0] || '') || undefined;

  // 7. If content is too short, report partial cleanly while preserving any extracted metadata/snippets
  if (stats.charCount < 250 && paragraphs.length < 2) {
    return {
      ok: false,
      reason: 'partial',
      resolvedUrl: finalUrl,
      title: resolvedTitle || undefined,
      byline: finalByline,
      siteName: finalSiteName,
      excerpt: finalExcerpt,
      imageUrl,
      readTimeMinutes: stats.readTimeMinutes,
      wordCount: stats.wordCount,
      blocks,
      paragraphs,
      cached: false,
    };
  }

  const result = {
    ok: true,
    resolvedUrl: finalUrl,
    title: resolvedTitle,
    ...(finalByline ? { byline: finalByline } : {}),
    siteName: finalSiteName,
    ...(finalExcerpt ? { excerpt: finalExcerpt } : {}),
    imageUrl,
    readTimeMinutes: stats.readTimeMinutes,
    wordCount: stats.wordCount,
    blocks,
    paragraphs,
  };

  setCachedArticle(cacheKey, result);

  return {
    ...result,
    cached: false,
  };
}
