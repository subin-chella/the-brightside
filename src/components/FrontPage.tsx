import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Mail,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react';
import { Article, CategoryId, TopicMeta } from '../types';
import { buildCategoryMap, DAILY_WISDOM, formatRelativeTime } from '../data/articles';

interface FrontPageProps {
  articles: Article[];
  topics: TopicMeta[];
  people: string[];
  maxArticles: number;
  maxAgeDays: number;
  refreshIntervalMinutes: number;
  readerProfile: string;
  activeCategory: CategoryId;
  searchQuery: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenSubmit: () => void;
  onManualRefresh: () => void;
  isLoading: boolean;
  isRefreshing: boolean;
  activeSources: string[];
}

function matchesTrackedPerson(article: Article, person: string): boolean {
  const target = person.toLowerCase();
  if (article.matchedPerson?.toLowerCase() === target) return true;
  const hay = `${article.headline} ${article.standfirst} ${article.kicker}`.toLowerCase();
  return hay.includes(target);
}

export const FrontPage: React.FC<FrontPageProps> = ({
  articles,
  topics,
  people,
  maxArticles,
  maxAgeDays,
  refreshIntervalMinutes,
  readerProfile,
  activeCategory,
  searchQuery,
  savedIds,
  onToggleSave,
  onOpenSubmit,
  onManualRefresh,
  isLoading,
  isRefreshing,
  activeSources,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPerson(null);
  }, [activeCategory]);

  const categoryMap = buildCategoryMap(topics);
  const activeTopicMeta = topics.find((t) => t.id === activeCategory);
  const isPeopleSection =
    activeTopicMeta?.type === 'people' || activeCategory === 'people';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltered = activeCategory !== 'all' || normalizedQuery.length > 0;

  const categoryScopedArticles = articles.filter(
    (a) => activeCategory === 'all' || a.category === activeCategory
  );

  const filteredArticles = categoryScopedArticles.filter((a) => {
    if (isPeopleSection && selectedPerson && !matchesTrackedPerson(a, selectedPerson)) {
      return false;
    }
    if (!normalizedQuery) return true;
    const topicLabel = (categoryMap[a.category] || a.category).toLowerCase();
    return (
      a.headline.toLowerCase().includes(normalizedQuery) ||
      a.standfirst.toLowerCase().includes(normalizedQuery) ||
      a.kicker.toLowerCase().includes(normalizedQuery) ||
      a.sourceName.toLowerCase().includes(normalizedQuery) ||
      (a.matchedPerson || '').toLowerCase().includes(normalizedQuery) ||
      topicLabel.includes(normalizedQuery)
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
            <div className="h-4 bg-[#E5E0D5] dark:bg-[#2C2B26] w-1/2" />
            <div className="h-24 bg-[#EAE5DA] dark:bg-[#242420]" />
            <div className="h-24 bg-[#EAE5DA] dark:bg-[#242420]" />
            <div className="h-24 bg-[#EAE5DA] dark:bg-[#242420]" />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <div className="h-10 bg-[#E5E0D5] dark:bg-[#2C2B26] w-5/6" />
            <div className="aspect-[16/10] bg-[#EAE5DA] dark:bg-[#242420]" />
            <div className="h-20 bg-[#EAE5DA] dark:bg-[#242420]" />
          </div>
          <div className="lg:col-span-3 space-y-4">
            <div className="aspect-[16/10] bg-[#EAE5DA] dark:bg-[#242420]" />
            <div className="h-6 bg-[#E5E0D5] dark:bg-[#2C2B26]" />
            <div className="h-24 bg-[#EAE5DA] dark:bg-[#242420]" />
          </div>
        </div>
      </main>
    );
  }

  if (isFiltered) {
    const sectionLabel = categoryMap[activeCategory] || activeCategory;
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#141414] dark:border-[#D8D3C8] pb-3 mb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#1B5E42] dark:text-[#46B987] font-semibold">
              {normalizedQuery ? 'Search Results' : 'Configured Beat'}
            </p>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] dark:text-[#F2EFE7] mt-1">
              {normalizedQuery ? `Stories matching “${searchQuery}”` : sectionLabel}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#55524C] dark:text-[#B3AEA4]">
              {filteredArticles.length} {filteredArticles.length === 1 ? 'story' : 'stories'} (of{' '}
              {articles.length}/{maxArticles} cap)
            </span>
            <Link
              to="/"
              className="font-semibold text-[#1B5E42] dark:text-[#46B987] hover:underline"
            >
              ← Back to Front Page
            </Link>
          </div>
        </div>

        {/* Tracked People Filter Bar on the People section */}
        {isPeopleSection && people.length > 0 && (
          <div className="mb-8 p-4 bg-[#F2EFE7]/75 dark:bg-[#1B1B18] border border-[#DCD7CC] dark:border-[#2E2D28]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7]">
                Tracked People ({people.length})
              </p>
              <span className="text-[11px] text-[#55524C] dark:text-[#B3AEA4]">
                Configured in{' '}
                <code className="text-[#141414] dark:text-[#F2EFE7]">news.config.json</code>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  selectedPerson === null
                    ? 'border-[#141414] dark:border-[#F2EFE7] bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210]'
                    : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#55524C] dark:text-[#B3AEA4] hover:border-[#141414] dark:hover:border-[#D8D3C8] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
                }`}
              >
                <span>All Tracked People</span>
                <span className="opacity-75">({categoryScopedArticles.length})</span>
              </button>
              {people.map((person) => {
                const count = categoryScopedArticles.filter((a) =>
                  matchesTrackedPerson(a, person)
                ).length;
                const isSelected = selectedPerson === person;
                return (
                  <button
                    key={person}
                    type="button"
                    onClick={() => setSelectedPerson(isSelected ? null : person)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1B5E42] dark:border-[#46B987] bg-[#1B5E42] dark:bg-[#247A56] text-white'
                        : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#121210] text-[#141414] dark:text-[#F2EFE7] hover:border-[#1B5E42] dark:hover:border-[#46B987] hover:text-[#1B5E42] dark:hover:text-[#46B987]'
                    }`}
                  >
                    <User className="w-3 h-3" />
                    <span>{person}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10.5px] px-1 rounded-xs ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-[#F2EFE7] dark:bg-[#22221E] text-[#55524C] dark:text-[#B3AEA4]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filteredArticles.length === 0 ? (
          <div className="py-16 text-center border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] px-6">
            <p className="font-headline text-xl font-bold text-[#141414] dark:text-[#F2EFE7]">
              {selectedPerson
                ? `No positive stories for ${selectedPerson} in this edition yet.`
                : 'No positive stories matched this filter in the current live edition.'}
            </p>
            <p className="text-sm text-[#55524C] dark:text-[#B3AEA4] mt-2 max-w-lg mx-auto">
              Every headline passes strict positive &amp; constructive filters. Refresh the live
              wire for newly published updates or browse the full Front Page.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onManualRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B5E42] hover:bg-[#144832] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Refreshing…' : 'Refresh Live Wire'}</span>
              </button>
              {selectedPerson ? (
                <button
                  type="button"
                  onClick={() => setSelectedPerson(null)}
                  className="px-4 py-2 border border-[#141414] dark:border-[#D8D3C8] text-[#141414] dark:text-[#F2EFE7] text-xs font-semibold uppercase tracking-wider hover:bg-[#141414] dark:hover:bg-[#F2EFE7] hover:text-white dark:hover:text-[#121210] transition-colors cursor-pointer"
                >
                  Show All People
                </button>
              ) : (
                <Link
                  to="/"
                  className="px-4 py-2 border border-[#141414] dark:border-[#D8D3C8] text-[#141414] dark:text-[#F2EFE7] text-xs font-semibold uppercase tracking-wider hover:bg-[#141414] dark:hover:bg-[#F2EFE7] hover:text-white dark:hover:text-[#121210] transition-colors"
                >
                  View All Stories
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {filteredArticles.map((article) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className="group flex flex-col border-b border-[#DCD7CC] dark:border-[#2E2D28] pb-6"
                >
                  <Link
                    to={`/article/${article.slug}`}
                    className="text-left focus:outline-none block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] mb-4">
                      <img
                        src={article.imageUrl}
                        alt={article.headline}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                        {article.kicker}
                      </p>
                      {article.matchedPerson && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] border border-[#DCD7CC] dark:border-[#2E2D28] text-[#A65E26] dark:text-[#E09A5B]">
                          <User className="w-2.5 h-2.5" />
                          {article.matchedPerson}
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-xl font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                      {article.headline}
                    </h3>
                    <p className="font-body text-[15px] text-[#55524C] dark:text-[#B3AEA4] mt-2.5 leading-relaxed line-clamp-3">
                      {article.standfirst}
                    </p>
                  </Link>
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#55524C] dark:text-[#8F8A80]">
                    <span>
                      {formatRelativeTime(article.publishedIso)} · {article.readTimeMinutes} min
                      read
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      className={`p-1 transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[#1B5E42] dark:text-[#46B987]'
                          : 'text-[#8A857C] dark:text-[#8F8A80] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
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

  // Empty state if live API returned 0 positive stories for the current config
  if (articles.length === 0) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="py-16 text-center border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] px-6">
          <p className="text-xs uppercase tracking-[0.15em] font-bold text-[#1B5E42] dark:text-[#46B987] mb-2">
            Live Briefing
          </p>
          <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] dark:text-[#F2EFE7]">
            No positive stories matched your configured criteria yet.
          </h2>
          <p className="text-sm text-[#55524C] dark:text-[#B3AEA4] mt-2 max-w-lg mx-auto">
            Check your topics and people in{' '}
            <code className="text-[#141414] dark:text-[#F2EFE7]">news.config.json</code> or click
            Refresh to pull the latest constructive headlines.
          </p>
          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B5E42] hover:bg-[#144832] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing…' : 'Refresh Live Wire'}</span>
          </button>
        </div>
      </main>
    );
  }

  // Distribute live curated articles across classic broadsheet sections (capped at maxArticles)
  const leadArticle = articles[0];
  const editorPick = articles[1];
  const secondaryRightPick = articles[2];
  const gridArticles = articles.slice(3, 7);
  const featureArticle = articles.length > 7 ? articles[7] : undefined;
  const dispatches = articles.slice(8, 13);
  const moreWireArticles = articles.slice(13, maxArticles);

  const secondaryBandHeading =
    topics.length > 0
      ? topics
          .slice(0, 4)
          .map((t) => t.label)
          .join(' · ')
      : 'Curated Engineering & Progress';

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
      {/* ABOVE-THE-FOLD CLASSIC 3-COLUMN BROADSHEET GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#141414] dark:border-[#D8D3C8]">
        {/* LEFT COLUMN (3 cols): Latest Dispatches or Configured Beats Index + Reflection */}
        <aside className="lg:col-span-3 lg:border-r lg:border-[#DCD7CC] dark:lg:border-[#2E2D28] lg:pr-7 order-2 lg:order-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#141414] dark:border-[#D8D3C8] pb-2 mb-4">
            <h2 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7]">
              {dispatches.length > 0 ? 'Latest Dispatches' : 'Configured Beats'}
            </h2>
            <span
              className="w-2 h-2 rounded-full bg-[#1B5E42] dark:bg-[#46B987]"
              title="Live curated positive updates"
            />
          </div>

          {dispatches.length > 0 ? (
            <div className="divide-y divide-[#DCD7CC] dark:divide-[#2E2D28]">
              {dispatches.map((item) => (
                <div key={item.id} className="py-4 first:pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#55524C] dark:text-[#8F8A80] mb-1">
                    <span className="font-semibold text-[#1B5E42] dark:text-[#46B987]">
                      {categoryMap[item.category] || item.category}
                    </span>
                    {item.matchedPerson && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-[#A65E26] dark:text-[#E09A5B]">
                          {item.matchedPerson}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>{formatRelativeTime(item.publishedIso)}</span>
                  </div>
                  <Link
                    to={`/article/${item.slug}`}
                    className="text-left group focus:outline-none block"
                  >
                    <h3 className="font-headline text-[16px] font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                      {item.headline}
                    </h3>
                  </Link>
                  <p className="font-body text-[13.5px] text-[#55524C] dark:text-[#B3AEA4] mt-1.5 leading-relaxed line-clamp-2">
                    {item.standfirst}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[#DCD7CC] dark:divide-[#2E2D28]">
              {topics.map((topic) => {
                const count = articles.filter((a) => a.category === topic.id).length;
                return (
                  <Link
                    key={topic.id}
                    to={`/section/${topic.id}`}
                    className="py-3 first:pt-1 flex items-center justify-between text-sm group"
                  >
                    <span className="font-headline font-semibold text-[#141414] dark:text-[#F2EFE7] group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                      {topic.label}
                    </span>
                    <span className="text-xs text-[#55524C] dark:text-[#B3AEA4] font-medium">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Editorial Note Box */}
          <div className="mt-auto pt-5">
            <div className="bg-[#F2EFE7] dark:bg-[#22221E] border-t-2 border-[#A65E26] dark:border-[#E09A5B] p-4">
              <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-[#A65E26] dark:text-[#E09A5B] mb-2">
                Editorial Note
              </p>
              <blockquote className="font-body italic text-sm text-[#141414] dark:text-[#F2EFE7] leading-relaxed">
                {DAILY_WISDOM.quote}
              </blockquote>
              <p className="text-[11px] text-[#55524C] dark:text-[#B3AEA4] mt-2 font-medium">
                — {DAILY_WISDOM.attribution}
              </p>
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN (6 cols): Commanding Lead Story */}
        <article className="lg:col-span-6 lg:border-r lg:border-[#DCD7CC] dark:lg:border-[#2E2D28] lg:pr-7 order-1 lg:order-2 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#1B5E42] dark:text-[#46B987]">
                {leadArticle.kicker}
              </span>
              {leadArticle.matchedPerson && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] border border-[#DCD7CC] dark:border-[#2E2D28] text-[#A65E26] dark:text-[#E09A5B]">
                  <User className="w-2.5 h-2.5" />
                  {leadArticle.matchedPerson}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onToggleSave(leadArticle.id)}
              className={`inline-flex items-center gap-1 text-xs cursor-pointer transition-colors shrink-0 ${
                savedIds.includes(leadArticle.id)
                  ? 'text-[#1B5E42] dark:text-[#46B987] font-semibold'
                  : 'text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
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
            <h2 className="font-headline text-3xl sm:text-[38px] font-bold text-[#141414] dark:text-[#F2EFE7] leading-[1.15] group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
              {leadArticle.headline}
            </h2>

            <p className="font-body text-[17px] text-[#44413B] dark:text-[#C8C3B8] mt-3.5 leading-relaxed">
              {leadArticle.standfirst}
            </p>

            <div className="mt-5">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420]">
                <img
                  src={leadArticle.imageUrl}
                  alt={leadArticle.headline}
                  className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-700"
                />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2 text-[11.5px] text-[#6B675E] dark:text-[#8F8A80]">
                <span className="line-clamp-1">{leadArticle.imageCaption}</span>
                <span className="shrink-0 text-[10.5px] uppercase tracking-wider">
                  {leadArticle.imageCredit}
                </span>
              </div>
            </div>
          </Link>

          {/* Lead Story Excerpt + Metadata */}
          <div className="mt-5 pt-4 border-t border-[#DCD7CC] dark:border-[#2E2D28]">
            <p className="font-body text-[15.5px] text-[#2C2A27] dark:text-[#DCD7CC] leading-relaxed line-clamp-4">
              <span className="font-bold uppercase tracking-wider text-xs mr-1.5 text-[#141414] dark:text-[#F2EFE7]">
                {leadArticle.dateline} —
              </span>
              {leadArticle.body[0]}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#55524C] dark:text-[#B3AEA4]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#141414] dark:text-[#F2EFE7]">
                  {leadArticle.author}
                </span>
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
                className="inline-flex items-center gap-1 font-semibold text-[#1B5E42] dark:text-[#46B987] hover:underline"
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
              <div className="border-b border-[#141414] dark:border-[#D8D3C8] pb-2 mb-4">
                <h2 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7]">
                  Editor’s Pick
                </h2>
              </div>

              <Link
                to={`/article/${editorPick.slug}`}
                className="text-left group focus:outline-none block"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] mb-3">
                  <img
                    src={editorPick.imageUrl}
                    alt={editorPick.headline}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                    {editorPick.kicker}
                  </p>
                  {editorPick.matchedPerson && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] text-[#A65E26] dark:text-[#E09A5B]">
                      <User className="w-2.5 h-2.5" />
                      {editorPick.matchedPerson}
                    </span>
                  )}
                </div>
                <h3 className="font-headline text-xl font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                  {editorPick.headline}
                </h3>
                <p className="font-body text-[14.5px] text-[#55524C] dark:text-[#B3AEA4] mt-2 leading-relaxed line-clamp-3">
                  {editorPick.standfirst}
                </p>
                <p className="text-xs text-[#6B675E] dark:text-[#8F8A80] mt-2.5">
                  {editorPick.sourceName} · {formatRelativeTime(editorPick.publishedIso)}
                </p>
              </Link>

              {secondaryRightPick && (
                <div className="mt-5 pt-4 border-t border-[#DCD7CC] dark:border-[#2E2D28]">
                  <Link
                    to={`/article/${secondaryRightPick.slug}`}
                    className="text-left group focus:outline-none block"
                  >
                    <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987] mb-1">
                      {secondaryRightPick.kicker}
                    </p>
                    <h4 className="font-headline text-[16.5px] font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                      {secondaryRightPick.headline}
                    </h4>
                    <p className="text-xs text-[#6B675E] dark:text-[#8F8A80] mt-1.5">
                      {formatRelativeTime(secondaryRightPick.publishedIso)} ·{' '}
                      {secondaryRightPick.readTimeMinutes} min
                    </p>
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Live Edition Wire Status */}
          <div className="border-t border-[#DCD7CC] dark:border-[#2E2D28] pt-5">
            <h3 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7] mb-3.5">
              Edition Cap &amp; Wire
            </h3>
            <div className="space-y-3">
              <div className="bg-white dark:bg-[#1B1B18] border border-[#DCD7CC] dark:border-[#2E2D28] px-4 py-3 flex items-baseline gap-3.5">
                <span className="font-masthead text-2xl font-bold text-[#1B5E42] dark:text-[#46B987] shrink-0">
                  {articles.length}/{maxArticles}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141414] dark:text-[#F2EFE7]">
                    Curated Positive Stories
                  </p>
                  <p className="text-[11.5px] text-[#55524C] dark:text-[#B3AEA4] leading-snug mt-0.5">
                    Capped at {maxArticles} stories · Last {maxAgeDays} days
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-[#1B1B18] border border-[#DCD7CC] dark:border-[#2E2D28] px-4 py-3 flex items-baseline gap-3.5">
                <span className="font-masthead text-2xl font-bold text-[#1B5E42] dark:text-[#46B987] shrink-0">
                  {refreshIntervalMinutes}m
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141414] dark:text-[#F2EFE7]">
                    Auto-Refresh Cadence
                  </p>
                  <p className="text-[11.5px] text-[#55524C] dark:text-[#B3AEA4] leading-snug mt-0.5">
                    Synced from {activeSources.length || topics.length} active positive feeds
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* SECONDARY 4-COLUMN EDITORIAL BAND */}
      {gridArticles.length > 0 && (
        <section className="py-10 border-b border-[#DCD7CC] dark:border-[#2E2D28]">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <h2 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414] dark:text-[#F2EFE7]">
              {secondaryBandHeading}
            </h2>
            <span className="text-xs text-[#55524C] dark:text-[#B3AEA4]">
              Constructive Signal for {readerProfile}s
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-8">
            {gridArticles.map((article, idx) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className={`group flex flex-col ${
                    idx !== 0 ? 'lg:border-l lg:border-[#DCD7CC] dark:lg:border-[#2E2D28] lg:pl-6' : ''
                  } ${idx !== gridArticles.length - 1 ? 'lg:pr-6' : ''} ${
                    idx % 2 === 0 ? 'sm:pr-6 lg:pr-6' : 'sm:pl-6'
                  }`}
                >
                  <Link
                    to={`/article/${article.slug}`}
                    className="text-left focus:outline-none block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] mb-3.5">
                      <img
                        src={article.imageUrl}
                        alt={article.headline}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <p className="text-[11px] uppercase tracking-[0.11em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                        {article.kicker}
                      </p>
                      {article.matchedPerson && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] text-[#A65E26] dark:text-[#E09A5B]">
                          <User className="w-2.5 h-2.5" />
                          {article.matchedPerson}
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-[19px] font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                      {article.headline}
                    </h3>
                    <p className="font-body text-[14px] text-[#55524C] dark:text-[#B3AEA4] mt-2 leading-relaxed line-clamp-3">
                      {article.standfirst}
                    </p>
                  </Link>

                  <div className="mt-auto pt-4 flex items-center justify-between text-[11.5px] text-[#6B675E] dark:text-[#8F8A80]">
                    <span>
                      {formatRelativeTime(article.publishedIso)} · {article.readTimeMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      className={`p-1 transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[#1B5E42] dark:text-[#46B987]'
                          : 'text-[#8A857C] dark:text-[#8F8A80] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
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
        <section className="my-10 bg-[#F2EFE7] dark:bg-[#1B1B18] border-y border-[#DCD7CC] dark:border-[#2E2D28] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <Link
                to={`/article/${featureArticle.slug}`}
                className="block w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] group"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={featureArticle.imageUrl}
                    alt={featureArticle.headline}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                  />
                </div>
              </Link>
              <p className="text-[11px] text-[#6B675E] dark:text-[#8F8A80] mt-2">
                {featureArticle.imageCaption} — {featureArticle.imageCredit}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] font-bold text-[#A65E26] dark:text-[#E09A5B] mb-2.5">
                <Sparkles className="w-3.5 h-3.5" />
                Feature Spotlight · {featureArticle.sourceName}
              </span>

              <Link
                to={`/article/${featureArticle.slug}`}
                className="text-left group focus:outline-none block"
              >
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] dark:text-[#F2EFE7] leading-tight group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                  {featureArticle.headline}
                </h2>
              </Link>

              <p className="font-body text-[16px] text-[#44413B] dark:text-[#C8C3B8] mt-3.5 leading-relaxed">
                {featureArticle.standfirst}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
                <span className="text-xs text-[#55524C] dark:text-[#B3AEA4]">
                  {featureArticle.author} · {featureArticle.readTimeMinutes} min read
                </span>
                <Link
                  to={`/article/${featureArticle.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210] text-xs font-semibold tracking-wide hover:bg-[#1B5E42] dark:hover:bg-[#46B987] dark:hover:text-[#0D1A13] transition-colors"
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
        <section className="py-8 border-b border-[#DCD7CC] dark:border-[#2E2D28]">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <h2 className="text-xs uppercase tracking-[0.16em] font-bold text-[#141414] dark:text-[#F2EFE7]">
              More From Today’s Briefing ({articles.length} / {maxArticles})
            </h2>
            <span className="text-xs text-[#55524C] dark:text-[#B3AEA4]">
              Sources: {activeSources.slice(0, 5).join(' · ') || 'Configured Positive Feeds'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
            {moreWireArticles.map((art) => (
              <Link
                key={art.id}
                to={`/article/${art.slug}`}
                className="group border-b border-[#EAE5DA] dark:border-[#272622] pb-5 flex flex-col justify-between focus:outline-none"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                      {art.kicker}
                    </p>
                    {art.matchedPerson && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#F2EFE7] dark:bg-[#22221E] text-[#A65E26] dark:text-[#E09A5B]">
                        <User className="w-2.5 h-2.5" />
                        {art.matchedPerson}
                      </span>
                    )}
                  </div>
                  <h3 className="font-headline text-[18px] font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors">
                    {art.headline}
                  </h3>
                  <p className="font-body text-[14px] text-[#55524C] dark:text-[#B3AEA4] mt-1.5 line-clamp-2 leading-relaxed">
                    {art.standfirst}
                  </p>
                </div>
                <p className="text-[11px] text-[#6B675E] dark:text-[#8F8A80] mt-2.5">
                  {art.author} · {formatRelativeTime(art.publishedIso)} · {art.readTimeMinutes} min
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* EDITORIAL CHARTER & MORNING NEWSLETTER STRIP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-10 pb-6">
        <div className="lg:col-span-6 border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-[#1B5E42] dark:text-[#46B987] mb-2">
              Our Editorial Charter
            </p>
            <h3 className="font-headline text-2xl font-bold text-[#141414] dark:text-[#F2EFE7] leading-snug">
              High-signal, mood-safe journalism curated for {readerProfile}s.
            </h3>
            <p className="font-body text-[15px] text-[#55524C] dark:text-[#B3AEA4] mt-3 leading-relaxed">
              The Brightside filters out outrage, layoffs, and political mudslinging. Every{' '}
              {refreshIntervalMinutes} minutes our wire curates up to {maxArticles} constructive
              stories from the last {maxAgeDays} days across your configured topics and tracked
              leaders in{' '}
              <code className="text-xs text-[#141414] dark:text-[#F2EFE7]">news.config.json</code>.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={onOpenSubmit}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B5E42] dark:text-[#46B987] hover:underline cursor-pointer"
            >
              Spot an inspiring engineering or civic win? Submit a story tip →
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 border border-[#141414] dark:border-[#3A3832] bg-[#141414] dark:bg-[#1B1B18] text-[#FAF9F5] dark:text-[#F2EFE7] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[#8CD3B0] dark:text-[#46B987] font-semibold mb-2">
              <Mail className="w-3.5 h-3.5" />
              <span>The Morning Engineering Digest</span>
            </div>
            <h3 className="font-headline text-2xl font-bold text-white dark:text-[#F2EFE7] leading-snug">
              Start your workday with five constructive AI, tech &amp; builder breakthroughs.
            </h3>
            <p className="text-sm text-[#C8C4BA] dark:text-[#B3AEA4] mt-2.5 leading-relaxed">
              Zero doomscrolling, zero hype anxiety — just calm, useful progress before standup.
            </p>
          </div>

          {subscribed ? (
            <div className="mt-6 flex items-center gap-2.5 bg-[#1B5E42] dark:bg-[#247A56] text-white px-4 py-3 text-sm">
              <Check className="w-4 h-4 shrink-0" />
              <span>Welcome aboard! Your first Morning Digest arrives tomorrow at 7 a.m.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-white/10 dark:bg-[#121210] border border-white/25 dark:border-[#2E2D28] px-4 py-2.5 text-sm text-white dark:text-[#F2EFE7] placeholder:text-[#A8A49B] dark:placeholder:text-[#8F8A80] focus:outline-none focus:border-[#8CD3B0] dark:focus:border-[#46B987]"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#1B5E42] hover:bg-[#237754] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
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
