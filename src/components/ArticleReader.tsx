import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Type,
} from 'lucide-react';
import { Article } from '../types';
import { formatFullDate, formatRelativeTime } from '../data/articles';

interface ArticleReaderProps {
  articles: Article[];
  isLoading: boolean;
  savedIds: string[];
  onToggleSave: (id: string) => void;
}

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  articles,
  isLoading,
  savedIds,
  onToggleSave,
}) => {
  const { slug } = useParams<{ slug: string }>();
  const [fontScale, setFontScale] = useState<'normal' | 'large'>('normal');
  const [copied, setCopied] = useState(false);

  const article = articles.find((a) => a.slug === slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    if (article) {
      document.title = `${article.headline} — The Brightside`;
    }
    return () => {
      document.title = 'The Brightside — Independent Journal of Positive News';
    };
  }, [article]);

  if (isLoading && !article) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 animate-pulse space-y-5">
        <div className="h-4 w-40 bg-[#E5E0D5]" />
        <div className="h-12 w-full bg-[#E5E0D5]" />
        <div className="aspect-[16/9] w-full bg-[#EAE5DA]" />
        <div className="h-32 w-full bg-[#EAE5DA]" />
      </main>
    );
  }

  if (!article) {
    return (
      <main className="max-w-[740px] mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-xs uppercase tracking-[0.16em] font-bold text-[#1B5E42] mb-2">
          Edition Archive
        </p>
        <h1 className="font-headline text-3xl font-bold text-[#141414]">
          This story is no longer in the active 30-minute wire.
        </h1>
        <p className="font-body text-base text-[#55524C] mt-3">
          Our positive news edition refreshes automatically every 30 minutes with fresh stories.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 bg-[#141414] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#1B5E42] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Return to Front Page
        </Link>
      </main>
    );
  }

  const isSaved = savedIds.includes(article.id);
  const relatedArticles = articles
    .filter((a) => a.id !== article.id)
    .sort((a, b) => (a.category === article.category ? -1 : 1) - (b.category === article.category ? -1 : 1))
    .slice(0, 3);

  const handleCopyPermalink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main>
      <article className="bg-[#FAF9F5]">
        {/* Reader Action Bar */}
        <div className="border-b border-[#DCD7CC] bg-white/80">
          <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141414] hover:text-[#1B5E42] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Front Page
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Font Size Toggle */}
              <button
                type="button"
                onClick={() => setFontScale((prev) => (prev === 'normal' ? 'large' : 'normal'))}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  fontScale === 'large'
                    ? 'border-[#141414] bg-[#141414] text-white'
                    : 'border-[#DCD7CC] bg-white text-[#55524C] hover:text-[#141414]'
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
                    ? 'border-[#1B5E42] text-[#1B5E42] bg-[#1B5E42]/5 font-semibold'
                    : 'border-[#DCD7CC] bg-white text-[#55524C] hover:text-[#141414]'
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#DCD7CC] bg-white text-[#55524C] hover:text-[#141414] transition-colors cursor-pointer text-[11px] font-medium"
                aria-label="Copy article permalink"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#1B5E42]" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Article Header */}
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Link
              to={`/section/${article.category}`}
              className="text-xs uppercase tracking-[0.15em] font-bold text-[#1B5E42] hover:underline"
            >
              {article.kicker}
            </Link>
          </div>

          <h1 className="font-headline text-3xl sm:text-5xl font-bold text-[#141414] leading-[1.15]">
            {article.headline}
          </h1>

          <p className="font-body text-lg sm:text-xl text-[#44413B] mt-4 leading-relaxed">
            {article.standfirst}
          </p>

          {/* Byline */}
          <div className="mt-6 py-4 border-y border-[#DCD7CC] flex flex-wrap items-center justify-between gap-3 text-xs text-[#55524C]">
            <div>
              <p className="font-bold text-[#141414] text-sm">By {article.author}</p>
              <p className="text-[#6B675E] mt-0.5">
                Originally reported by {article.sourceName}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span>{formatFullDate(article.publishedIso)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {article.readTimeMinutes} min read
              </span>
            </div>
          </div>
        </div>

        {/* Hero Photograph */}
        <figure className="max-w-[960px] mx-auto px-4 sm:px-6 my-8">
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAE5DA]">
            <img
              src={article.imageUrl}
              alt={article.headline}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="mt-2.5 flex flex-wrap justify-between gap-2 text-xs text-[#55524C] border-b border-[#DCD7CC] pb-3">
            <span>{article.imageCaption}</span>
            <span className="text-[11px] uppercase tracking-wider text-[#7A756B]">
              {article.imageCredit}
            </span>
          </figcaption>
        </figure>

        {/* Article Body */}
        <div className="max-w-[700px] mx-auto px-4 sm:px-6 pb-10 space-y-6">
          {article.body.map((paragraph, idx) => (
            <p
              key={idx}
              className={`font-body text-[#1F1E1C] leading-[1.85] ${
                fontScale === 'large' ? 'text-[21px]' : 'text-[18.5px]'
              } ${idx === 0 ? 'drop-cap' : ''}`}
            >
              {idx === 0 && (
                <span className="font-sans font-bold uppercase tracking-wider text-xs mr-2 text-[#141414]">
                  {article.dateline} —
                </span>
              )}
              {paragraph}
            </p>
          ))}

          {/* Source Attribution & Original Link Box */}
          {article.sourceUrl && (
            <div className="mt-10 pt-6 border-t border-[#DCD7CC]">
              <div className="bg-[#F2EFE7] border-l-[3px] border-[#1B5E42] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#1B5E42]">
                    Original Reporting Source
                  </p>
                  <p className="text-sm text-[#141414] mt-1 font-medium">
                    Read the full original story at {article.sourceName}
                  </p>
                </div>
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#141414] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#1B5E42] transition-colors shrink-0"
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
          <section className="border-t border-[#141414] bg-[#F2EFE7]/70 py-12">
            <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
              <h3 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414] mb-6">
                More Positive Stories
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {relatedArticles.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/article/${rel.slug}`}
                    className="text-left group focus:outline-none flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] mb-3">
                      <img
                        src={rel.imageUrl}
                        alt={rel.headline}
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1200&q=85';
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] mb-1">
                      {rel.kicker}
                    </p>
                    <h4 className="font-headline text-lg font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                      {rel.headline}
                    </h4>
                    <p className="text-[11.5px] text-[#6B675E] mt-1.5">
                      {formatRelativeTime(rel.publishedIso)} · {rel.readTimeMinutes} min read
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </main>
  );
};
