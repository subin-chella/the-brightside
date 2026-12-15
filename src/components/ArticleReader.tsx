import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Type,
  User,
} from 'lucide-react';
import { Article, ArticleContentBlock, FullArticleResponse, TopicMeta } from '../types';
import { buildCategoryMap, formatFullDate, formatRelativeTime } from '../data/articles';

const fullArticleCache = new Map<string, FullArticleResponse>();
const MAX_CLIENT_CACHE = 100;

function setClientCache(key: string, value: FullArticleResponse) {
  if (fullArticleCache.has(key)) {
    fullArticleCache.delete(key);
  }
  fullArticleCache.set(key, value);
  if (fullArticleCache.size > MAX_CLIENT_CACHE) {
    const oldestKey = fullArticleCache.keys().next().value;
    if (oldestKey) fullArticleCache.delete(oldestKey);
  }
}

function isAlreadyFullLength(article: Article): boolean {
  if (!article.sourceUrl) return true;
  return article.body.length >= 5 && article.body.join(' ').length >= 1500;
}

function getUnavailableNote(sourceName: string, reason?: string): string {
  switch (reason) {
    case 'paywall':
      return `${sourceName} requires a subscriber sign-in to read the full text directly. You can open the original story below or retry.`;
    case 'blocked':
      return `${sourceName} does not allow direct reader extraction for this page. You can read the summary above or open the original story directly.`;
    case 'partial':
      return `Only a brief excerpt was returned directly by ${sourceName}. Open the original story to read any remaining sections or retry.`;
    default:
      return `Full text wasn’t available directly from ${sourceName} just now. You can retry loading it here or open the original story.`;
  }
}

interface ArticleReaderProps {
  articles: Article[];
  topics: TopicMeta[];
  refreshIntervalMinutes: number;
  readerProfile: string;
  isLoading: boolean;
  savedIds: string[];
  readIds: string[];
  onToggleSave: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onToggleRead: (id: string) => void;
}

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  articles,
  topics,
  refreshIntervalMinutes,
  readerProfile,
  isLoading,
  savedIds,
  readIds,
  onToggleSave,
  onMarkAsRead,
  onToggleRead,
}) => {
  const { slug } = useParams<{ slug: string }>();
  const [fontScale, setFontScale] = useState<'normal' | 'large'>('normal');
  const [copied, setCopied] = useState(false);
  const [fullArticle, setFullArticle] = useState<FullArticleResponse | null>(null);
  const [isLoadingFull, setIsLoadingFull] = useState(false);
  const [fetchAttempt, setFetchAttempt] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const autoMarkedIdRef = useRef<string | null>(null);

  const categoryMap = buildCategoryMap(topics);
  const article = articles.find((a) => a.slug === slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setHeroImgFailed(false);
  }, [slug]);

  // Automatically mark an article as read once when opened
  useEffect(() => {
    if (article?.id && autoMarkedIdRef.current !== article.id) {
      autoMarkedIdRef.current = article.id;
      onMarkAsRead(article.id);
    }
  }, [article?.id, onMarkAsRead]);

  useEffect(() => {
    if (article) {
      document.title = `${article.headline} — The Brightside`;
    }
    return () => {
      document.title = `The Brightside — Positive News Briefing for ${readerProfile}s`;
    };
  }, [article, readerProfile]);

  useEffect(() => {
    if (!article || isAlreadyFullLength(article)) {
      setFullArticle(null);
      setIsLoadingFull(false);
      return;
    }

    const cacheKey = article.sourceUrl;
    const cached = fullArticleCache.get(cacheKey);
    if (cached) {
      setFullArticle(cached);
      setIsLoadingFull(false);
      return;
    }

    const controller = new AbortController();
    setFullArticle(null);
    setIsLoadingFull(true);

    const apiUrl = `/api/article?url=${encodeURIComponent(article.sourceUrl)}&title=${encodeURIComponent(article.headline)}`;

    fetch(apiUrl, { signal: controller.signal })
      .then(async (res) => {
        const data: FullArticleResponse = await res.json();
        if (controller.signal.aborted) return;
        const normalized: FullArticleResponse = {
          ...data,
          blocks: Array.isArray(data.blocks) ? data.blocks : [],
          paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs : [],
        };
        setClientCache(cacheKey, normalized);
        setFullArticle(normalized);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFullArticle({
          ok: false,
          reason: 'unavailable',
          blocks: [],
          paragraphs: [],
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingFull(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [article?.id, article?.sourceUrl, article?.headline, fetchAttempt]);

  if (isLoading && !article) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 animate-pulse space-y-5">
        <div className="h-4 w-40 bg-[#E5E0D5] dark:bg-[#2C2B26]" />
        <div className="h-12 w-full bg-[#E5E0D5] dark:bg-[#2C2B26]" />
        <div className="aspect-[16/9] w-full bg-[#EAE5DA] dark:bg-[#242420]" />
        <div className="h-32 w-full bg-[#EAE5DA] dark:bg-[#242420]" />
      </main>
    );
  }

  if (!article) {
    return (
      <main className="max-w-[740px] mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-xs uppercase tracking-[0.16em] font-bold text-[#1B5E42] dark:text-[#46B987] mb-2">
          Edition Archive
        </p>
        <h1 className="font-headline text-3xl font-bold text-[#141414] dark:text-[#F2EFE7]">
          This story is no longer in the active {refreshIntervalMinutes}-minute briefing.
        </h1>
        <p className="font-body text-base text-[#55524C] dark:text-[#B3AEA4] mt-3">
          Our curated positive edition refreshes automatically every {refreshIntervalMinutes}{' '}
          minutes with fresh stories matching your configured topics.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210] text-xs font-semibold uppercase tracking-wider hover:bg-[#1B5E42] dark:hover:bg-[#46B987] dark:hover:text-[#0D1A13] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Return to Front Page
        </Link>
      </main>
    );
  }

  const readSet = new Set(readIds);
  const isRead = readSet.has(article.id);
  const isSaved = savedIds.includes(article.id);
  const relatedArticles = articles
    .filter((a) => a.id !== article.id)
    .sort(
      (a, b) =>
        (a.category === article.category ? -1 : 1) - (b.category === article.category ? -1 : 1)
    )
    .slice(0, 3);

  const handleCopyPermalink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRetryFullArticle = () => {
    if (article.sourceUrl) {
      fullArticleCache.delete(article.sourceUrl);
    }
    setHeroImgFailed(false);
    setFetchAttempt((n) => n + 1);
  };

  const hasExtractedFullContent = Boolean(
    fullArticle?.ok &&
      ((fullArticle.blocks && fullArticle.blocks.length > 0) ||
        (fullArticle.paragraphs && fullArticle.paragraphs.length > 0))
  );

  const contentBlocks: ArticleContentBlock[] = hasExtractedFullContent
    ? fullArticle!.blocks.length > 0
      ? fullArticle!.blocks
      : fullArticle!.paragraphs.map((text) => ({ type: 'paragraph', text }))
    : article.body.map((text) => ({ type: 'paragraph', text }));

  const firstParagraphIndex = contentBlocks.findIndex((b) => b.type === 'paragraph');

  const usesUnsplashFallback = article.imageUrl.includes('images.unsplash.com');
  const displayImageUrl =
    !heroImgFailed && usesUnsplashFallback && fullArticle?.imageUrl
      ? fullArticle.imageUrl
      : article.imageUrl;

  const displayAuthor =
    fullArticle?.ok && fullArticle.byline?.trim() ? fullArticle.byline.trim() : article.author;

  const displayReadTime =
    fullArticle?.ok &&
    typeof fullArticle.readTimeMinutes === 'number' &&
    fullArticle.readTimeMinutes > 0
      ? fullArticle.readTimeMinutes
      : article.readTimeMinutes;

  const originalUrl = fullArticle?.resolvedUrl || article.sourceUrl;

  const showUnavailableNote =
    !isLoadingFull && !isAlreadyFullLength(article) && fullArticle !== null && !fullArticle.ok;

  return (
    <main>
      <article className="bg-[#FAF9F5] dark:bg-[#121210] transition-colors duration-200">
        {/* Reader Action Bar */}
        <div className="border-b border-[#DCD7CC] dark:border-[#2E2D28] bg-white/80 dark:bg-[#1B1B18]/85">
          <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141414] dark:text-[#F2EFE7] hover:text-[#1B5E42] dark:hover:text-[#46B987] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Front Page
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Read / Unread Toggle */}
              <button
                type="button"
                onClick={() => onToggleRead(article.id)}
                data-testid="toggle-read-button"
                aria-pressed={isRead}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                  isRead
                    ? 'border-[#DCD7CC] dark:border-[#2E2D28] bg-[#F2EFE7] dark:bg-[#22221E] text-[#55524C] dark:text-[#B3AEA4] hover:border-[#141414] dark:hover:border-[#D8D3C8] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
                    : 'border-[#1B5E42] dark:border-[#46B987] bg-[#1B5E42]/5 dark:bg-[#46B987]/15 text-[#1B5E42] dark:text-[#46B987]'
                }`}
                title={isRead ? 'Mark story as unread' : 'Mark story as read'}
              >
                {isRead ? (
                  <Check className="w-3.5 h-3.5 text-[#1B5E42] dark:text-[#46B987]" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-[#1B5E42] dark:bg-[#46B987]" />
                )}
                <span>{isRead ? 'Mark Unread' : 'Mark Read'}</span>
              </button>

              {/* Font Size Toggle */}
              <button
                type="button"
                onClick={() => setFontScale((prev) => (prev === 'normal' ? 'large' : 'normal'))}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  fontScale === 'large'
                    ? 'border-[#141414] dark:border-[#F2EFE7] bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210]'
                    : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
                }`}
                title="Toggle reading font size"
              >
                <Type className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold">
                  {fontScale === 'large' ? 'A-' : 'A+'}
                </span>
              </button>

              {/* Save Button */}
              <button
                type="button"
                onClick={() => onToggleSave(article.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-[#1B5E42] dark:border-[#46B987] text-[#1B5E42] dark:text-[#46B987] bg-[#1B5E42]/5 dark:bg-[#46B987]/15 font-semibold'
                    : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
                }`}
                aria-label="Bookmark article"
              >
                <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              {/* Copy Permalink Button */}
              <button
                type="button"
                onClick={handleCopyPermalink}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] transition-colors cursor-pointer text-[11px] font-medium"
                aria-label="Copy article permalink"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#1B5E42] dark:text-[#46B987]" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>

              {/* Subtle Open Original Button */}
              {originalUrl && (
                <a
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#141414] dark:text-[#F2EFE7] hover:border-[#1B5E42] dark:hover:border-[#46B987] hover:text-[#1B5E42] dark:hover:text-[#46B987] transition-colors text-[11px] font-medium"
                  title={`Open original story at ${article.sourceName}`}
                >
                  <span className="hidden md:inline">Open Original</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Article Header */}
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <Link
              to={`/section/${article.category}`}
              className="text-xs uppercase tracking-[0.15em] font-bold text-[#1B5E42] dark:text-[#46B987] hover:underline"
            >
              {article.kicker || categoryMap[article.category] || article.category}
            </Link>
            {article.matchedPerson && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] border border-[#DCD7CC] dark:border-[#2E2D28] text-[#A65E26] dark:text-[#E09A5B]">
                <User className="w-3 h-3" />
                {article.matchedPerson}
              </span>
            )}
          </div>

          <h1 className="font-headline text-3xl sm:text-5xl font-bold text-[#141414] dark:text-[#F2EFE7] leading-[1.15]">
            {article.headline}
          </h1>

          <p className="font-body text-lg sm:text-xl text-[#44413B] dark:text-[#C8C3B8] mt-4 leading-relaxed">
            {article.standfirst}
          </p>

          {/* Byline */}
          <div className="mt-6 py-4 border-y border-[#DCD7CC] dark:border-[#2E2D28] flex flex-wrap items-center justify-between gap-3 text-xs text-[#55524C] dark:text-[#B3AEA4]">
            <div>
              <p className="font-bold text-[#141414] dark:text-[#F2EFE7] text-sm">
                By {displayAuthor}
              </p>
              <p className="text-[#6B675E] dark:text-[#8F8A80] mt-0.5">
                Originally reported by {fullArticle?.siteName || article.sourceName}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span>{formatFullDate(article.publishedIso)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {displayReadTime} min read
              </span>
              {hasExtractedFullContent && fullArticle?.wordCount && fullArticle.wordCount > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[#1B5E42] dark:text-[#46B987] font-medium">
                    Full article ({fullArticle.wordCount.toLocaleString()} words)
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Hero Photograph */}
        <figure className="max-w-[960px] mx-auto px-4 sm:px-6 my-8">
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420]">
            <img
              src={displayImageUrl}
              alt={article.headline}
              onError={(e) => {
                if (!heroImgFailed && displayImageUrl !== article.imageUrl) {
                  setHeroImgFailed(true);
                } else {
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=85';
                }
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="mt-2.5 flex flex-wrap justify-between gap-2 text-xs text-[#55524C] dark:text-[#B3AEA4] border-b border-[#DCD7CC] dark:border-[#2E2D28] pb-3">
            <span>{article.imageCaption}</span>
            <span className="text-[11px] uppercase tracking-wider text-[#7A756B] dark:text-[#8F8A80]">
              {article.imageCredit}
            </span>
          </figcaption>
        </figure>

        {/* Article Body */}
        <div
          className="max-w-[700px] mx-auto px-4 sm:px-6 pb-10 space-y-6"
          data-testid="article-reader-body"
        >
          {isLoadingFull ? (
            <>
              {/* Lead RSS summary while full article loads */}
              {article.body[0] && (
                <p
                  className={`font-body text-[#1F1E1C] dark:text-[#E6E2D8] leading-[1.85] drop-cap ${
                    fontScale === 'large' ? 'text-[21px]' : 'text-[18.5px]'
                  }`}
                >
                  <span className="font-sans font-bold uppercase tracking-wider text-xs mr-2 text-[#141414] dark:text-[#F2EFE7]">
                    {article.dateline} —
                  </span>
                  {article.body[0]}
                </p>
              )}

              {/* Broadsheet Loading Skeleton */}
              <div
                role="status"
                aria-live="polite"
                className="border-t border-[#DCD7CC] dark:border-[#2E2D28] pt-6 space-y-5"
              >
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1B5E42] dark:text-[#46B987]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading full article from {article.sourceName}…</span>
                </div>
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-full" />
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-11/12" />
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-10/12" />
                </div>
                <div className="animate-pulse space-y-3 pt-2">
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-full" />
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-9/12" />
                  <div className="h-4 bg-[#EAE5DA] dark:bg-[#242420] w-11/12" />
                </div>
              </div>
            </>
          ) : (
            <>
              {contentBlocks.map((block, idx) => {
                if (block.type === 'heading') {
                  return (
                    <h2
                      key={idx}
                      className={`font-headline font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug pt-3 ${
                        fontScale === 'large' ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {block.text}
                    </h2>
                  );
                }

                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className={`border-l-[3px] border-[#1B5E42] dark:border-[#46B987] pl-5 py-1 my-2 font-body italic text-[#2C2A27] dark:text-[#DCD7CC] leading-[1.75] ${
                        fontScale === 'large' ? 'text-[21px]' : 'text-[19px]'
                      }`}
                    >
                      {block.text}
                    </blockquote>
                  );
                }

                if (block.type === 'list') {
                  return (
                    <ul
                      key={idx}
                      className={`list-disc pl-6 space-y-2 font-body text-[#1F1E1C] dark:text-[#E6E2D8] leading-[1.75] ${
                        fontScale === 'large' ? 'text-[20px]' : 'text-[18px]'
                      }`}
                    >
                      {block.items.map((item, itemIdx) => (
                        <li key={itemIdx}>{item}</li>
                      ))}
                    </ul>
                  );
                }

                const isLeadParagraph = idx === firstParagraphIndex;
                return (
                  <p
                    key={idx}
                    className={`font-body text-[#1F1E1C] dark:text-[#E6E2D8] leading-[1.85] ${
                      fontScale === 'large' ? 'text-[21px]' : 'text-[18.5px]'
                    } ${isLeadParagraph ? 'drop-cap' : ''}`}
                  >
                    {isLeadParagraph && (
                      <span className="font-sans font-bold uppercase tracking-wider text-xs mr-2 text-[#141414] dark:text-[#F2EFE7]">
                        {article.dateline} —
                      </span>
                    )}
                    {block.text}
                  </p>
                );
              })}

              {/* Calm editorial note when publisher blocks extraction or is paywalled */}
              {showUnavailableNote && (
                <div className="bg-[#F2EFE7] dark:bg-[#22221E] border border-[#DCD7CC] dark:border-[#2E2D28] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#A65E26] dark:text-[#E09A5B]">
                      Reader Summary View
                    </p>
                    <p className="text-xs sm:text-sm text-[#44413B] dark:text-[#C8C3B8] mt-1 leading-relaxed">
                      {getUnavailableNote(article.sourceName, fullArticle?.reason)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleRetryFullArticle}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#141414] dark:border-[#D8D3C8] bg-white dark:bg-[#1B1B18] text-[#141414] dark:text-[#F2EFE7] hover:bg-[#141414] dark:hover:bg-[#F2EFE7] hover:text-white dark:hover:text-[#121210] transition-colors text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Source Attribution & Original Link Box */}
          {originalUrl && (
            <div className="mt-10 pt-6 border-t border-[#DCD7CC] dark:border-[#2E2D28]">
              <div className="bg-[#F2EFE7] dark:bg-[#22221E] border-l-[3px] border-[#1B5E42] dark:border-[#46B987] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#1B5E42] dark:text-[#46B987]">
                    Original Reporting Source
                  </p>
                  <p className="text-sm text-[#141414] dark:text-[#F2EFE7] mt-1 font-medium">
                    Read the original published page at {fullArticle?.siteName || article.sourceName}
                  </p>
                </div>
                <a
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210] text-xs font-semibold uppercase tracking-wider hover:bg-[#1B5E42] dark:hover:bg-[#46B987] dark:hover:text-[#0D1A13] transition-colors shrink-0"
                >
                  Open Original
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Related Positive Stories */}
        {relatedArticles.length > 0 && (
          <section className="border-t border-[#141414] dark:border-[#D8D3C8] bg-[#F2EFE7]/70 dark:bg-[#181815] py-12">
            <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
              <h3 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414] dark:text-[#F2EFE7] mb-6">
                More Constructive Stories
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {relatedArticles.map((rel) => {
                  const isRelRead = readSet.has(rel.id);
                  return (
                    <Link
                      key={rel.id}
                      to={`/article/${rel.slug}`}
                      data-read={isRelRead ? 'true' : 'false'}
                      className="text-left group focus:outline-none flex flex-col"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] mb-3">
                        <img
                          src={rel.imageUrl}
                          alt={rel.headline}
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=85';
                          }}
                          className={`w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-500 ${
                            isRelRead ? 'opacity-75' : ''
                          }`}
                          loading="lazy"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {isRelRead ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#EAE5DA] dark:bg-[#242420] text-[#55524C] dark:text-[#B3AEA4] border border-[#DCD7CC] dark:border-[#2E2D28]">
                            <Check className="w-2.5 h-2.5" />
                            Read
                          </span>
                        ) : (
                          <span
                            className="w-2 h-2 rounded-full bg-[#1B5E42] dark:bg-[#46B987] shrink-0"
                            title="Unread"
                          />
                        )}
                        <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                          {rel.kicker}
                        </p>
                      </div>
                      <h4
                        className={`font-headline text-lg font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                          isRelRead
                            ? 'text-[#6B675E] dark:text-[#8F8A80]'
                            : 'text-[#141414] dark:text-[#F2EFE7]'
                        }`}
                      >
                        {rel.headline}
                      </h4>
                      <p className="text-[11.5px] text-[#6B675E] dark:text-[#8F8A80] mt-1.5">
                        {formatRelativeTime(rel.publishedIso)} · {rel.readTimeMinutes} min read
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </article>
    </main>
  );
};
