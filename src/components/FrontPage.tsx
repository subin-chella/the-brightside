import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Check, Clock, Mail, Sparkles } from 'lucide-react';
import { Article, CategoryId } from '../types';
import { CATEGORY_MAP, DAILY_WISDOM, formatRelativeTime } from '../data/articles';

interface FrontPageProps {
  articles: Article[];
  activeCategory: CategoryId;
  searchQuery: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenSubmit: () => void;
  isLoading: boolean;
  activeSources: string[];
}

export const FrontPage: React.FC<FrontPageProps> = ({
  articles,
  activeCategory,
  searchQuery,
  savedIds,
  onToggleSave,
  onOpenSubmit,
  isLoading,
  activeSources,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltered = activeCategory !== 'all' || normalizedQuery.length > 0;

  const filteredArticles = articles.filter((a) => {
    const matchesCat = activeCategory === 'all' || a.category === activeCategory;
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return (
      a.headline.toLowerCase().includes(normalizedQuery) ||
      a.standfirst.toLowerCase().includes(normalizedQuery) ||
      a.kicker.toLowerCase().includes(normalizedQuery) ||
      a.sourceName.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  if (isLoading && articles.length === 0) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-3 space-y-5">
            <div className="h-4 bg-[#E5E0D5] w-1/2" />
            <div className="h-24 bg-[#EAE5DA]" />
            <div className="h-24 bg-[#EAE5DA]" />
            <div className="h-24 bg-[#EAE5DA]" />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <div className="h-10 bg-[#E5E0D5] w-5/6" />
            <div className="aspect-[16/10] bg-[#EAE5DA]" />
            <div className="h-20 bg-[#EAE5DA]" />
          </div>
          <div className="lg:col-span-3 space-y-4">
            <div className="aspect-[16/10] bg-[#EAE5DA]" />
            <div className="h-6 bg-[#E5E0D5]" />
            <div className="h-24 bg-[#EAE5DA]" />
          </div>
        </div>
      </main>
    );
  }

  if (isFiltered) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#141414] pb-3 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#1B5E42] font-semibold">
              {normalizedQuery ? 'Search Results' : 'Section Desk'}
            </p>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] mt-1">
              {normalizedQuery
                ? `Stories matching “${searchQuery}”`
                : CATEGORY_MAP[activeCategory] || 'News'}
            </h2>
          </div>
          <Link
            to="/"
            className="text-xs font-semibold text-[#1B5E42] hover:underline"
          >
            ← Back to Front Page
          </Link>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="py-16 text-center border border-[#DCD7CC] bg-white px-6">
            <p className="font-headline text-xl text-[#141414]">
              No stories matched your filter in the current live edition.
            </p>
            <p className="text-sm text-[#55524C] mt-2">
              Try another keyword or return to the Front Page for today’s full positive wire.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {filteredArticles.map((article) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className="group flex flex-col border-b border-[#DCD7CC] pb-6"
                >
                  <Link
                    to={`/article/${article.slug}`}
                    className="text-left focus:outline-none block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] mb-4">
                      <img
                        src={article.imageUrl}
                        alt={article.headline}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] mb-1.5">
                      {article.kicker}
                    </p>
                    <h3 className="font-headline text-xl font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                      {article.headline}
                    </h3>
                    <p className="font-body text-[15px] text-[#55524C] mt-2.5 leading-relaxed line-clamp-3">
                      {article.standfirst}
                    </p>
                  </Link>
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#55524C]">
                    <span>
                      {formatRelativeTime(article.publishedIso)} · {article.readTimeMinutes} min read
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      className={`p-1 transition-colors cursor-pointer ${
                        isSaved ? 'text-[#1B5E42]' : 'text-[#8A857C] hover:text-[#141414]'
                      }`}
                      aria-label="Save article"
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  // Distribute live RSS articles across classic broadsheet sections
  const leadArticle = articles[0];
  const editorPick = articles[1];
  const secondaryRightPick = articles[2];
  const gridArticles = articles.slice(3, 7);
  const featureArticle = articles[7] || articles[1];
  const dispatches = articles.slice(8, 13);
  const moreWireArticles = articles.slice(13, 25);

  if (!leadArticle) return null;

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
      {/* ABOVE-THE-FOLD CLASSIC 3-COLUMN BROADSHEET GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#141414]">
        {/* LEFT COLUMN (3 cols): Latest Live Dispatches + Reflection */}
        <aside className="lg:col-span-3 lg:border-r lg:border-[#DCD7CC] lg:pr-7 order-2 lg:order-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#141414] pb-2 mb-4">
            <h2 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414]">
              Latest Dispatches
            </h2>
            <span className="w-2 h-2 rounded-full bg-[#1B5E42]" title="Live RSS positive updates" />
          </div>

          <div className="divide-y divide-[#DCD7CC]">
            {dispatches.map((item) => (
              <div key={item.id} className="py-4 first:pt-1">
                <div className="flex items-center gap-2 text-[11px] text-[#55524C] mb-1">
                  <span className="font-semibold text-[#1B5E42]">
                    {CATEGORY_MAP[item.category] || 'World'}
                  </span>
                  <span>·</span>
                  <span>{formatRelativeTime(item.publishedIso)}</span>
                </div>
                <Link
                  to={`/article/${item.slug}`}
                  className="text-left group focus:outline-none block"
                >
                  <h3 className="font-headline text-[16px] font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                    {item.headline}
                  </h3>
                </Link>
                <p className="font-body text-[13.5px] text-[#55524C] mt-1.5 leading-relaxed line-clamp-2">
                  {item.standfirst}
                </p>
              </div>
            ))}
          </div>

          {/* Daily Wisdom Box */}
          <div className="mt-auto pt-5">
            <div className="bg-[#F2EFE7] border-t-2 border-[#A65E26] p-4">
              <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-[#A65E26] mb-2">
                Editorial Note
              </p>
              <blockquote className="font-body italic text-sm text-[#141414] leading-relaxed">
                {DAILY_WISDOM.quote}
              </blockquote>
              <p className="text-[11px] text-[#55524C] mt-2 font-medium">
                — {DAILY_WISDOM.attribution}
              </p>
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN (6 cols): Commanding Lead Story */}
        <article className="lg:col-span-6 lg:border-r lg:border-[#DCD7CC] lg:pr-7 order-1 lg:order-2 flex flex-col">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#1B5E42]">
              {leadArticle.kicker}
            </span>
            <button
              type="button"
              onClick={() => onToggleSave(leadArticle.id)}
              className={`inline-flex items-center gap-1 text-xs cursor-pointer transition-colors ${
                savedIds.includes(leadArticle.id)
                  ? 'text-[#1B5E42] font-semibold'
                  : 'text-[#55524C] hover:text-[#141414]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={savedIds.includes(leadArticle.id) ? 'currentColor' : 'none'}
              />
              <span>{savedIds.includes(leadArticle.id) ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <Link
            to={`/article/${leadArticle.slug}`}
            className="text-left group focus:outline-none block"
          >
            <h2 className="font-headline text-3xl sm:text-[38px] font-bold text-[#141414] leading-[1.15] group-hover:text-[#1B5E42] transition-colors">
              {leadArticle.headline}
            </h2>

            <p className="font-body text-[17px] text-[#44413B] mt-3.5 leading-relaxed">
              {leadArticle.standfirst}
            </p>

            <div className="mt-5">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA]">
                <img
                  src={leadArticle.imageUrl}
                  alt={leadArticle.headline}
                  className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-700"
                />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2 text-[11.5px] text-[#6B675E]">
                <span className="line-clamp-1">{leadArticle.imageCaption}</span>
                <span className="shrink-0 text-[10.5px] uppercase tracking-wider">
                  {leadArticle.imageCredit}
                </span>
              </div>
            </div>
          </Link>

          {/* Lead Story Excerpt + Metadata */}
          <div className="mt-5 pt-4 border-t border-[#DCD7CC]">
            <p className="font-body text-[15.5px] text-[#2C2A27] leading-relaxed line-clamp-4">
              <span className="font-bold uppercase tracking-wider text-xs mr-1.5 text-[#141414]">
                {leadArticle.dateline} —
              </span>
              {leadArticle.body[0]}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#55524C]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#141414]">{leadArticle.author}</span>
                <span>·</span>
                <span>{formatRelativeTime(leadArticle.publishedIso)}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {leadArticle.readTimeMinutes} min read
                </span>
              </div>
              <Link
                to={`/article/${leadArticle.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-[#1B5E42] hover:underline"
              >
                Continue Reading
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </article>

        {/* RIGHT COLUMN (3 cols): Editor's Pick + Live Edition Stats */}
        <aside className="lg:col-span-3 order-3 flex flex-col gap-6">
          {editorPick && (
            <div>
              <div className="border-b border-[#141414] pb-2 mb-4">
                <h2 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414]">
                  Editor’s Pick
                </h2>
              </div>

              <Link
                to={`/article/${editorPick.slug}`}
                className="text-left group focus:outline-none block"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] mb-3">
                  <img
                    src={editorPick.imageUrl}
                    alt={editorPick.headline}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] mb-1">
                  {editorPick.kicker}
                </p>
                <h3 className="font-headline text-xl font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                  {editorPick.headline}
                </h3>
                <p className="font-body text-[14.5px] text-[#55524C] mt-2 leading-relaxed line-clamp-3">
                  {editorPick.standfirst}
                </p>
                <p className="text-xs text-[#6B675E] mt-2.5">
                  {editorPick.sourceName} · {formatRelativeTime(editorPick.publishedIso)}
                </p>
              </Link>

              {secondaryRightPick && (
                <div className="mt-5 pt-4 border-t border-[#DCD7CC]">
                  <Link
                    to={`/article/${secondaryRightPick.slug}`}
                    className="text-left group focus:outline-none block"
                  >
                    <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] mb-1">
                      {secondaryRightPick.kicker}
                    </p>
                    <h4 className="font-headline text-[16.5px] font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                      {secondaryRightPick.headline}
                    </h4>
                    <p className="text-xs text-[#6B675E] mt-1.5">
                      {formatRelativeTime(secondaryRightPick.publishedIso)} ·{' '}
                      {secondaryRightPick.readTimeMinutes} min
                    </p>
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Live Edition Wire Status */}
          <div className="border-t border-[#DCD7CC] pt-5">
            <h3 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414] mb-3.5">
              Live Edition Wire
            </h3>
            <div className="space-y-3">
              <div className="bg-white border border-[#DCD7CC] px-4 py-3 flex items-baseline gap-3.5">
                <span className="font-masthead text-2xl font-bold text-[#1B5E42] shrink-0">
                  {articles.length}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141414]">Positive Stories Today</p>
                  <p className="text-[11.5px] text-[#55524C] leading-snug mt-0.5">
                    Every article has its own permanent link
                  </p>
                </div>
              </div>
              <div className="bg-white border border-[#DCD7CC] px-4 py-3 flex items-baseline gap-3.5">
                <span className="font-masthead text-2xl font-bold text-[#1B5E42] shrink-0">
                  30m
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141414]">Auto-Refresh Cadence</p>
                  <p className="text-[11.5px] text-[#55524C] leading-snug mt-0.5">
                    Synced from {activeSources.length || 8} positive RSS feeds
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* SECONDARY 4-COLUMN EDITORIAL BAND */}
      {gridArticles.length > 0 && (
        <section className="py-10 border-b border-[#DCD7CC]">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414]">
              Science, Ecology, Innovation &amp; World
            </h2>
            <span className="text-xs text-[#55524C]">Verified Constructive Reporting</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-8">
            {gridArticles.map((article, idx) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className={`group flex flex-col ${
                    idx !== 0 ? 'lg:border-l lg:border-[#DCD7CC] lg:pl-6' : ''
                  } ${idx !== gridArticles.length - 1 ? 'lg:pr-6' : ''} ${
                    idx % 2 === 0 ? 'sm:pr-6 lg:pr-6' : 'sm:pl-6'
                  }`}
                >
                  <Link
                    to={`/article/${article.slug}`}
                    className="text-left focus:outline-none block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] mb-3.5">
                      <img
                        src={article.imageUrl}
                        alt={article.headline}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.11em] font-semibold text-[#1B5E42] mb-1.5">
                      {article.kicker}
                    </p>
                    <h3 className="font-headline text-[19px] font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                      {article.headline}
                    </h3>
                    <p className="font-body text-[14px] text-[#55524C] mt-2 leading-relaxed line-clamp-3">
                      {article.standfirst}
                    </p>
                  </Link>

                  <div className="mt-auto pt-4 flex items-center justify-between text-[11.5px] text-[#6B675E]">
                    <span>
                      {formatRelativeTime(article.publishedIso)} · {article.readTimeMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      className={`p-1 transition-colors cursor-pointer ${
                        isSaved ? 'text-[#1B5E42]' : 'text-[#8A857C] hover:text-[#141414]'
                      }`}
                      aria-label="Bookmark story"
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SPECIAL REPORT / LONGFORM FEATURE BAND */}
      {featureArticle && (
        <section className="my-10 bg-[#F2EFE7] border-y border-[#DCD7CC] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <Link
                to={`/article/${featureArticle.slug}`}
                className="block w-full overflow-hidden bg-[#EAE5DA] group"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={featureArticle.imageUrl}
                    alt={featureArticle.headline}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                  />
                </div>
              </Link>
              <p className="text-[11px] text-[#6B675E] mt-2">
                {featureArticle.imageCaption} — {featureArticle.imageCredit}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] font-bold text-[#A65E26] mb-2.5">
                <Sparkles className="w-3.5 h-3.5" />
                Feature Spotlight · {featureArticle.sourceName}
              </span>

              <Link
                to={`/article/${featureArticle.slug}`}
                className="text-left group focus:outline-none block"
              >
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] leading-tight group-hover:text-[#1B5E42] transition-colors">
                  {featureArticle.headline}
                </h2>
              </Link>

              <p className="font-body text-[16px] text-[#44413B] mt-3.5 leading-relaxed">
                {featureArticle.standfirst}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
                <span className="text-xs text-[#55524C]">
                  {featureArticle.author} · {featureArticle.readTimeMinutes} min read
                </span>
                <Link
                  to={`/article/${featureArticle.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-white text-xs font-semibold tracking-wide hover:bg-[#1B5E42] transition-colors"
                >
                  Read Full Report
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MORE POSITIVE WIRE STORIES */}
      {moreWireArticles.length > 0 && (
        <section className="py-8 border-b border-[#DCD7CC]">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414]">
              More From Today’s Positive Wire
            </h2>
            <span className="text-xs text-[#55524C]">
              Sources: {activeSources.join(' · ') || 'Positive Newsrooms'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
            {moreWireArticles.map((art) => (
              <Link
                key={art.id}
                to={`/article/${art.slug}`}
                className="group border-b border-[#EAE5DA] pb-5 flex flex-col justify-between focus:outline-none"
              >
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] mb-1">
                    {art.kicker}
                  </p>
                  <h3 className="font-headline text-[18px] font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                    {art.headline}
                  </h3>
                  <p className="font-body text-[14px] text-[#55524C] mt-1.5 line-clamp-2 leading-relaxed">
                    {art.standfirst}
                  </p>
                </div>
                <p className="text-[11px] text-[#6B675E] mt-2.5">
                  {art.author} · {formatRelativeTime(art.publishedIso)} · {art.readTimeMinutes} min
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* EDITORIAL CHARTER & MORNING NEWSLETTER STRIP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-10 pb-6">
        <div className="lg:col-span-6 border border-[#DCD7CC] bg-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-[#1B5E42] mb-2">
              Our Editorial Charter
            </p>
            <h3 className="font-headline text-2xl font-bold text-[#141414] leading-snug">
              Serious journalism dedicated exclusively to human progress.
            </h3>
            <p className="font-body text-[15px] text-[#55524C] mt-3 leading-relaxed">
              The Brightside rejects outrage and clickbait. Every 30 minutes our wire curates verified
              breakthroughs in climate restoration, public health, innovation, and community
              kindness from trusted constructive newsrooms around the world.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={onOpenSubmit}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B5E42] hover:underline cursor-pointer"
            >
              Know a local changemaker? Submit a story tip →
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 border border-[#141414] bg-[#141414] text-[#FAF9F5] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[#8CD3B0] font-semibold mb-2">
              <Mail className="w-3.5 h-3.5" />
              <span>The Morning Briefing</span>
            </div>
            <h3 className="font-headline text-2xl font-bold text-white leading-snug">
              Start every morning at 7 a.m. with five verified stories of hope.
            </h3>
            <p className="text-sm text-[#C8C4BA] mt-2.5 leading-relaxed">
              Free daily digest. Zero noise, zero doomscrolling, unsubscribe anytime.
            </p>
          </div>

          {subscribed ? (
            <div className="mt-6 flex items-center gap-2.5 bg-[#1B5E42] text-white px-4 py-3 text-sm">
              <Check className="w-4 h-4 shrink-0" />
              <span>Welcome aboard! Your first Morning Edition arrives tomorrow at 7 a.m.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-white/10 border border-white/25 px-4 py-2.5 text-sm text-white placeholder:text-[#A8A49B] focus:outline-none focus:border-[#8CD3B0]"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#1B5E42] hover:bg-[#237754] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
};
