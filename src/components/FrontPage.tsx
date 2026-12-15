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

type ReadFilter = 'all' | 'unread' | 'read';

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
  readIds: string[];
  onToggleSave: (id: string) => void;
  onToggleRead: (id: string) => void;
  onMarkAllRead: (ids: string[]) => void;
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

function ReadStatusBadge({ isRead }: { isRead: boolean }) {
  if (isRead) {
    return (
      <span
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#EAE5DA] dark:bg-[#242420] text-[#55524C] dark:text-[#B3AEA4] border border-[#DCD7CC] dark:border-[#2E2D28] shrink-0"
        title="Read story"
      >
        <Check className="w-2.5 h-2.5" />
        Read
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#1B5E42] dark:text-[#46B987] shrink-0"
      title="Unread story"
    >
      <span className="w-2 h-2 rounded-full bg-[#1B5E42] dark:bg-[#46B987]" />
      Unread
    </span>
  );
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
  readIds,
  onToggleSave,
  onToggleRead,
  onMarkAllRead,
  onOpenSubmit,
  onManualRefresh,
  isLoading,
  isRefreshing,
  activeSources,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');

  useEffect(() => {
    setSelectedPerson(null);
  }, [activeCategory]);

  const readSet = new Set(readIds);
  const categoryMap = buildCategoryMap(topics);
  const activeTopicMeta = topics.find((t) => t.id === activeCategory);
  const isPeopleSection =
    activeTopicMeta?.type === 'people' || activeCategory === 'people';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isCategoryOrSearch = activeCategory !== 'all' || normalizedQuery.length > 0;

  const categoryScopedArticles = articles.filter(
    (a) => activeCategory === 'all' || a.category === activeCategory
  );

  // Scoped articles before applying the All/Unread/Read status filter (strictly newest-first)
  const scopedArticles = categoryScopedArticles.filter((a) => {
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

  const readCount = scopedArticles.filter((a) => readSet.has(a.id)).length;
  const unreadCount = scopedArticles.length - readCount;

  const filteredArticles = scopedArticles.filter((a) => {
    if (readFilter === 'unread') return !readSet.has(a.id);
    if (readFilter === 'read') return readSet.has(a.id);
    return true;
  });

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  const renderReadFilterBar = () => (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCD7CC] dark:border-[#2E2D28] pb-3 mb-6"
      data-testid="read-status-filter-bar"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setReadFilter('all')}
          data-testid="read-filter-all"
          aria-pressed={readFilter === 'all'}
          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
            readFilter === 'all'
              ? 'border-[#141414] dark:border-[#F2EFE7] bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210]'
              : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] text-[#55524C] dark:text-[#B3AEA4] hover:border-[#141414] dark:hover:border-[#D8D3C8] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
          }`}
        >
          <span>All</span>
          <span className="opacity-75">({scopedArticles.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setReadFilter('unread')}
          data-testid="read-filter-unread"
          aria-pressed={readFilter === 'unread'}
          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
            readFilter === 'unread'
              ? 'border-[#1B5E42] dark:border-[#46B987] bg-[#1B5E42] dark:bg-[#247A56] text-white'
              : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] text-[#141414] dark:text-[#F2EFE7] hover:border-[#1B5E42] dark:hover:border-[#46B987] hover:text-[#1B5E42] dark:hover:text-[#46B987]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              readFilter === 'unread' ? 'bg-white' : 'bg-[#1B5E42] dark:bg-[#46B987]'
            }`}
          />
          <span>Unread</span>
          <span className="opacity-80">({unreadCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setReadFilter('read')}
          data-testid="read-filter-read"
          aria-pressed={readFilter === 'read'}
          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
            readFilter === 'read'
              ? 'border-[#141414] dark:border-[#F2EFE7] bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210]'
              : 'border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] text-[#55524C] dark:text-[#B3AEA4] hover:border-[#141414] dark:hover:border-[#D8D3C8] hover:text-[#141414] dark:hover:text-[#F2EFE7]'
          }`}
        >
          <Check className="w-3 h-3" />
          <span>Read</span>
          <span className="opacity-75">({readCount})</span>
        </button>
      </div>

      <div className="flex items-center gap-3 text-[11.5px] text-[#6B675E] dark:text-[#8F8A80]">
        <span className="inline-flex items-center gap-1 font-medium">
          <Clock className="w-3 h-3 text-[#1B5E42] dark:text-[#46B987]" />
          Latest stories first
        </span>
        {unreadCount > 0 && scopedArticles.length > 0 && (
          <>
            <span className="text-[#DCD7CC] dark:text-[#2E2D28]">|</span>
            <button
              type="button"
              onClick={() => onMarkAllRead(scopedArticles.map((a) => a.id))}
              className="font-semibold text-[#55524C] dark:text-[#B3AEA4] hover:text-[#1B5E42] dark:hover:text-[#46B987] transition-colors cursor-pointer"
            >
              Mark all read
            </button>
          </>
        )}
      </div>
    </div>
  );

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

  // Filtered view: section desk, search results, OR Unread/Read filter active
  if (isCategoryOrSearch || readFilter !== 'all') {
    const sectionLabel = isCategoryOrSearch
      ? normalizedQuery
        ? `Stories matching “${searchQuery}”`
        : categoryMap[activeCategory] || activeCategory
      : readFilter === 'unread'
        ? 'Unread Stories'
        : 'Read Stories';

    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#141414] dark:border-[#D8D3C8] pb-3 mb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#1B5E42] dark:text-[#46B987] font-semibold">
              {normalizedQuery
                ? 'Search Results'
                : isCategoryOrSearch
                  ? 'Configured Beat'
                  : 'Reading Filter'}
            </p>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#141414] dark:text-[#F2EFE7] mt-1">
              {sectionLabel}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#55524C] dark:text-[#B3AEA4]">
              {filteredArticles.length} {filteredArticles.length === 1 ? 'story' : 'stories'} (of{' '}
              {articles.length}/{maxArticles} cap)
            </span>
            {isCategoryOrSearch ? (
              <Link
                to="/"
                className="font-semibold text-[#1B5E42] dark:text-[#46B987] hover:underline"
              >
                ← Back to Front Page
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setReadFilter('all')}
                className="font-semibold text-[#1B5E42] dark:text-[#46B987] hover:underline cursor-pointer"
              >
                ← Full Broadsheet
              </button>
            )}
          </div>
        </div>

        {renderReadFilterBar()}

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
              {readFilter === 'read'
                ? 'You haven’t read any stories in this view yet.'
                : readFilter === 'unread'
                  ? 'You’re all caught up — zero unread stories here!'
                  : selectedPerson
                    ? `No positive stories for ${selectedPerson} in this edition yet.`
                    : 'No positive stories matched this filter in the current live edition.'}
            </p>
            <p className="text-sm text-[#55524C] dark:text-[#B3AEA4] mt-2 max-w-lg mx-auto">
              {readFilter !== 'all'
                ? 'Switch back to All stories or refresh the live wire for newly published constructive updates.'
                : 'Every headline passes strict positive & constructive filters. Refresh the live wire for newly published updates or browse the full Front Page.'}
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
              {readFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setReadFilter('all')}
                  className="px-4 py-2 border border-[#141414] dark:border-[#D8D3C8] text-[#141414] dark:text-[#F2EFE7] text-xs font-semibold uppercase tracking-wider hover:bg-[#141414] dark:hover:bg-[#F2EFE7] hover:text-white dark:hover:text-[#121210] transition-colors cursor-pointer"
                >
                  Show All Stories
                </button>
              ) : selectedPerson ? (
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
              const isRead = readSet.has(article.id);
              return (
                <article
                  key={article.id}
                  data-read={isRead ? 'true' : 'false'}
                  data-published={article.publishedIso}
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
                        className={`w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-500 ${
                          isRead ? 'opacity-75' : ''
                        }`}
                        loading="lazy"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <ReadStatusBadge isRead={isRead} />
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
                    <h3
                      className={`font-headline text-xl font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                        isRead
                          ? 'text-[#6B675E] dark:text-[#8F8A80]'
                          : 'text-[#141414] dark:text-[#F2EFE7]'
                      }`}
                    >
                      {article.headline}
                    </h3>
                    <p
                      className={`font-body text-[15px] mt-2.5 leading-relaxed line-clamp-3 ${
                        isRead
                          ? 'text-[#7A756B] dark:text-[#8F8A80]'
                          : 'text-[#55524C] dark:text-[#B3AEA4]'
                      }`}
                    >
                      {article.standfirst}
                    </p>
                  </Link>
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#55524C] dark:text-[#8F8A80]">
                    <span>
                      {formatRelativeTime(article.publishedIso)} · {article.readTimeMinutes} min
                      read
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleRead(article.id)}
                        className="px-1.5 py-0.5 text-[11px] text-[#6B675E] dark:text-[#8F8A80] hover:text-[#141414] dark:hover:text-[#F2EFE7] transition-colors cursor-pointer"
                        title={isRead ? 'Mark unread' : 'Mark read'}
                      >
                        {isRead ? 'Mark unread' : 'Mark read'}
                      </button>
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

  // Strictly newest-first slicing across the classic broadsheet layout:
  // [0] Lead Story (center top), [1..5] Latest Dispatches (left top),
  // [6..7] Next on the Wire / Editor's Pick (right top),
  // [8..11] Secondary 4-column band, [12] Feature Spotlight, [13..maxArticles] More Wire
  const leadArticle = articles[0];
  const hasFullBroadsheet = articles.length >= 8;
  const dispatches = hasFullBroadsheet ? articles.slice(1, 6) : articles.slice(1, 4);
  const editorPick = hasFullBroadsheet ? articles[6] : articles[4];
  const secondaryRightPick = hasFullBroadsheet ? articles[7] : articles[5];
  const gridArticles = hasFullBroadsheet ? articles.slice(8, 12) : articles.slice(6);
  const featureArticle = hasFullBroadsheet && articles.length > 12 ? articles[12] : undefined;
  const moreWireArticles = hasFullBroadsheet ? articles.slice(13, maxArticles) : [];

  const isLeadRead = readSet.has(leadArticle.id);
  const isEditorPickRead = editorPick ? readSet.has(editorPick.id) : false;
  const isSecondaryPickRead = secondaryRightPick ? readSet.has(secondaryRightPick.id) : false;
  const isFeatureRead = featureArticle ? readSet.has(featureArticle.id) : false;

  const secondaryBandHeading =
    topics.length > 0
      ? topics
          .slice(0, 4)
          .map((t) => t.label)
          .join(' · ')
      : 'Curated Engineering & Progress';

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* READ STATUS FILTER STRIP */}
      {renderReadFilterBar()}

      {/* ABOVE-THE-FOLD CLASSIC 3-COLUMN BROADSHEET GRID (DOM order strictly newest-first: [0], [1..5], [6..7]) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#141414] dark:border-[#D8D3C8]">
        {/* CENTER COLUMN (6 cols, DOM #1 -> newest story [0]): Commanding Lead Story */}
        <article
          data-read={isLeadRead ? 'true' : 'false'}
          data-published={leadArticle.publishedIso}
          className="lg:col-start-4 lg:col-span-6 lg:row-start-1 lg:border-r lg:border-[#DCD7CC] dark:lg:border-[#2E2D28] lg:pr-7 flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <ReadStatusBadge isRead={isLeadRead} />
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
            <h2
              className={`font-headline text-3xl sm:text-[38px] font-bold leading-[1.15] group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                isLeadRead
                  ? 'text-[#6B675E] dark:text-[#8F8A80]'
                  : 'text-[#141414] dark:text-[#F2EFE7]'
              }`}
            >
              {leadArticle.headline}
            </h2>

            <p
              className={`font-body text-[17px] mt-3.5 leading-relaxed ${
                isLeadRead
                  ? 'text-[#7A756B] dark:text-[#8F8A80]'
                  : 'text-[#44413B] dark:text-[#C8C3B8]'
              }`}
            >
              {leadArticle.standfirst}
            </p>

            <div className="mt-5">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420]">
                <img
                  src={leadArticle.imageUrl}
                  alt={leadArticle.headline}
                  className={`w-full h-full object-cover group-hover:scale-[1.015] transition-all duration-700 ${
                    isLeadRead ? 'opacity-75' : ''
                  }`}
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

        {/* LEFT COLUMN (3 cols, DOM #2 -> stories [1..5]): Latest Dispatches + Reflection */}
        <aside className="lg:col-start-1 lg:col-span-3 lg:row-start-1 lg:border-r lg:border-[#DCD7CC] dark:lg:border-[#2E2D28] lg:pr-7 flex flex-col">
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
              {dispatches.map((item) => {
                const isRead = readSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    data-read={isRead ? 'true' : 'false'}
                    data-published={item.publishedIso}
                    className="py-4 first:pt-1"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#55524C] dark:text-[#8F8A80] mb-1">
                      <ReadStatusBadge isRead={isRead} />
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
                      <h3
                        className={`font-headline text-[16px] font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                          isRead
                            ? 'text-[#6B675E] dark:text-[#8F8A80]'
                            : 'text-[#141414] dark:text-[#F2EFE7]'
                        }`}
                      >
                        {item.headline}
                      </h3>
                    </Link>
                    <p
                      className={`font-body text-[13.5px] mt-1.5 leading-relaxed line-clamp-2 ${
                        isRead
                          ? 'text-[#7A756B] dark:text-[#8F8A80]'
                          : 'text-[#55524C] dark:text-[#B3AEA4]'
                      }`}
                    >
                      {item.standfirst}
                    </p>
                  </div>
                );
              })}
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

        {/* RIGHT COLUMN (3 cols, DOM #3 -> stories [6..7]): Editor's Pick + Live Edition Stats */}
        <aside className="lg:col-start-10 lg:col-span-3 lg:row-start-1 flex flex-col gap-6">
          {editorPick && (
            <div>
              <div className="border-b border-[#141414] dark:border-[#D8D3C8] pb-2 mb-4">
                <h2 className="text-xs uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7]">
                  Next on the Wire
                </h2>
              </div>

              <div
                data-read={isEditorPickRead ? 'true' : 'false'}
                data-published={editorPick.publishedIso}
              >
                <Link
                  to={`/article/${editorPick.slug}`}
                  className="text-left group focus:outline-none block"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE5DA] dark:bg-[#242420] mb-3">
                    <img
                      src={editorPick.imageUrl}
                      alt={editorPick.headline}
                      className={`w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-500 ${
                        isEditorPickRead ? 'opacity-75' : ''
                      }`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <ReadStatusBadge isRead={isEditorPickRead} />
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
                  <h3
                    className={`font-headline text-xl font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                      isEditorPickRead
                        ? 'text-[#6B675E] dark:text-[#8F8A80]'
                        : 'text-[#141414] dark:text-[#F2EFE7]'
                    }`}
                  >
                    {editorPick.headline}
                  </h3>
                  <p
                    className={`font-body text-[14.5px] mt-2 leading-relaxed line-clamp-3 ${
                      isEditorPickRead
                        ? 'text-[#7A756B] dark:text-[#8F8A80]'
                        : 'text-[#55524C] dark:text-[#B3AEA4]'
                    }`}
                  >
                    {editorPick.standfirst}
                  </p>
                  <p className="text-xs text-[#6B675E] dark:text-[#8F8A80] mt-2.5">
                    {editorPick.sourceName} · {formatRelativeTime(editorPick.publishedIso)}
                  </p>
                </Link>
              </div>

              {secondaryRightPick && (
                <div
                  data-read={isSecondaryPickRead ? 'true' : 'false'}
                  data-published={secondaryRightPick.publishedIso}
                  className="mt-5 pt-4 border-t border-[#DCD7CC] dark:border-[#2E2D28]"
                >
                  <Link
                    to={`/article/${secondaryRightPick.slug}`}
                    className="text-left group focus:outline-none block"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <ReadStatusBadge isRead={isSecondaryPickRead} />
                      <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
                        {secondaryRightPick.kicker}
                      </p>
                    </div>
                    <h4
                      className={`font-headline text-[16.5px] font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                        isSecondaryPickRead
                          ? 'text-[#6B675E] dark:text-[#8F8A80]'
                          : 'text-[#141414] dark:text-[#F2EFE7]'
                      }`}
                    >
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

      {/* SECONDARY 4-COLUMN EDITORIAL BAND ([8..11]) */}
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
              const isRead = readSet.has(article.id);
              return (
                <article
                  key={article.id}
                  data-read={isRead ? 'true' : 'false'}
                  data-published={article.publishedIso}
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
                        className={`w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-500 ${
                          isRead ? 'opacity-75' : ''
                        }`}
                        loading="lazy"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <ReadStatusBadge isRead={isRead} />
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
                    <h3
                      className={`font-headline text-[19px] font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                        isRead
                          ? 'text-[#6B675E] dark:text-[#8F8A80]'
                          : 'text-[#141414] dark:text-[#F2EFE7]'
                      }`}
                    >
                      {article.headline}
                    </h3>
                    <p
                      className={`font-body text-[14px] mt-2 leading-relaxed line-clamp-3 ${
                        isRead
                          ? 'text-[#7A756B] dark:text-[#8F8A80]'
                          : 'text-[#55524C] dark:text-[#B3AEA4]'
                      }`}
                    >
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

      {/* SPECIAL REPORT / LONGFORM FEATURE BAND ([12]) */}
      {featureArticle && (
        <section
          data-read={isFeatureRead ? 'true' : 'false'}
          data-published={featureArticle.publishedIso}
          className="my-10 bg-[#F2EFE7] dark:bg-[#1B1B18] border-y border-[#DCD7CC] dark:border-[#2E2D28] p-6 sm:p-10"
        >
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
                    className={`w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-700 ${
                      isFeatureRead ? 'opacity-75' : ''
                    }`}
                  />
                </div>
              </Link>
              <p className="text-[11px] text-[#6B675E] dark:text-[#8F8A80] mt-2">
                {featureArticle.imageCaption} — {featureArticle.imageCredit}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <ReadStatusBadge isRead={isFeatureRead} />
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] font-bold text-[#A65E26] dark:text-[#E09A5B]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Feature Spotlight · {featureArticle.sourceName}
                </span>
              </div>

              <Link
                to={`/article/${featureArticle.slug}`}
                className="text-left group focus:outline-none block"
              >
                <h2
                  className={`font-headline text-2xl sm:text-3xl font-bold leading-tight group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                    isFeatureRead
                      ? 'text-[#6B675E] dark:text-[#8F8A80]'
                      : 'text-[#141414] dark:text-[#F2EFE7]'
                  }`}
                >
                  {featureArticle.headline}
                </h2>
              </Link>

              <p
                className={`font-body text-[16px] mt-3.5 leading-relaxed ${
                  isFeatureRead
                    ? 'text-[#7A756B] dark:text-[#8F8A80]'
                    : 'text-[#44413B] dark:text-[#C8C3B8]'
                }`}
              >
                {featureArticle.standfirst}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
                <span className="text-xs text-[#55524C] dark:text-[#B3AEA4]">
                  {featureArticle.author} · {formatRelativeTime(featureArticle.publishedIso)} ·{' '}
                  {featureArticle.readTimeMinutes} min read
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

      {/* MORE POSITIVE WIRE STORIES ([13..maxArticles]) */}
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
            {moreWireArticles.map((art) => {
              const isRead = readSet.has(art.id);
              return (
                <Link
                  key={art.id}
                  to={`/article/${art.slug}`}
                  data-read={isRead ? 'true' : 'false'}
                  data-published={art.publishedIso}
                  className="group border-b border-[#EAE5DA] dark:border-[#272622] pb-5 flex flex-col justify-between focus:outline-none"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <ReadStatusBadge isRead={isRead} />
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
                    <h3
                      className={`font-headline text-[18px] font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                        isRead
                          ? 'text-[#6B675E] dark:text-[#8F8A80]'
                          : 'text-[#141414] dark:text-[#F2EFE7]'
                      }`}
                    >
                      {art.headline}
                    </h3>
                    <p
                      className={`font-body text-[14px] mt-1.5 line-clamp-2 leading-relaxed ${
                        isRead
                          ? 'text-[#7A756B] dark:text-[#8F8A80]'
                          : 'text-[#55524C] dark:text-[#B3AEA4]'
                      }`}
                    >
                      {art.standfirst}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#6B675E] dark:text-[#8F8A80] mt-2.5">
                    {art.author} · {formatRelativeTime(art.publishedIso)} · {art.readTimeMinutes}{' '}
                    min
                  </p>
                </Link>
              );
            })}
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
