import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import {
  DEFAULT_MAX_AGE_DAYS,
  DEFAULT_MAX_ARTICLES,
  DEFAULT_PEOPLE,
  DEFAULT_READER_PROFILE,
  DEFAULT_REFRESH_INTERVAL_MINUTES,
  DEFAULT_TOPICS,
  FALLBACK_ARTICLES,
  formatFullDate,
  formatRelativeTime,
  isWithinMaxAge,
} from './data/articles';
import { Article, CategoryId, NewsFeedResponse, RefreshNotice, ThemeMode, TopicMeta } from './types';
import { Masthead } from './components/Masthead';
import { FrontPage } from './components/FrontPage';
import { ArticleReader } from './components/ArticleReader';
import { SubmitStoryModal } from './components/SubmitStoryModal';
import { SavedDrawer } from './components/SavedDrawer';
import { Footer } from './components/Footer';

const STORAGE_SAVED_KEY = 'vidiyal_saved_articles';
const STORAGE_THEME_KEY = 'brightside_theme';
const STORAGE_READ_KEY = 'brightside_read_articles';
const MAX_STORED_READ_IDS = 500;

function SectionPage({
  articles,
  topics,
  people,
  maxArticles,
  maxAgeDays,
  refreshIntervalMinutes,
  readerProfile,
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
  onCategoryChange,
}: {
  articles: Article[];
  topics: TopicMeta[];
  people: string[];
  maxArticles: number;
  maxAgeDays: number;
  refreshIntervalMinutes: number;
  readerProfile: string;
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
  onCategoryChange: (cat: CategoryId) => void;
}) {
  const { category } = useParams<{ category: string }>();

  const validCategoryIds = useMemo(
    () => new Set<string>(['all', ...topics.map((t) => t.id)]),
    [topics]
  );

  const resolvedCategory: CategoryId =
    category && validCategoryIds.has(category) ? category : 'all';

  useEffect(() => {
    onCategoryChange(resolvedCategory);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resolvedCategory, onCategoryChange]);

  return (
    <FrontPage
      articles={articles}
      topics={topics}
      people={people}
      maxArticles={maxArticles}
      maxAgeDays={maxAgeDays}
      refreshIntervalMinutes={refreshIntervalMinutes}
      readerProfile={readerProfile}
      activeCategory={resolvedCategory}
      searchQuery={searchQuery}
      savedIds={savedIds}
      readIds={readIds}
      onToggleSave={onToggleSave}
      onToggleRead={onToggleRead}
      onMarkAllRead={onMarkAllRead}
      onOpenSubmit={onOpenSubmit}
      onManualRefresh={onManualRefresh}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      activeSources={activeSources}
    />
  );
}

export function App() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [userSubmittedArticles, setUserSubmittedArticles] = useState<Article[]>([]);
  const [topics, setTopics] = useState<TopicMeta[]>(DEFAULT_TOPICS);
  const [people, setPeople] = useState<string[]>(DEFAULT_PEOPLE);
  const [maxArticles, setMaxArticles] = useState<number>(DEFAULT_MAX_ARTICLES);
  const [maxAgeDays, setMaxAgeDays] = useState<number>(DEFAULT_MAX_AGE_DAYS);
  const [refreshIntervalMinutes, setRefreshIntervalMinutes] = useState<number>(
    DEFAULT_REFRESH_INTERVAL_MINUTES
  );
  const [readerProfile, setReaderProfile] = useState<string>(DEFAULT_READER_PROFILE);
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<RefreshNotice | null>(null);

  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isSavedOpen, setIsSavedOpen] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_THEME_KEY);
      if (stored === 'dark' || stored === 'light') return stored;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  const prevArticleIdsRef = useRef<Set<string>>(new Set());
  const maxArticlesRef = useRef<number>(DEFAULT_MAX_ARTICLES);
  const maxAgeDaysRef = useRef<number>(DEFAULT_MAX_AGE_DAYS);
  const noticeTimerRef = useRef<number | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_READ_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_STORED_READ_IDS)
        : [];
    } catch {
      return [];
    }
  });

  const showRefreshNotice = useCallback((notice: RefreshNotice) => {
    setRefreshNotice(notice);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setRefreshNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Keep relative "Last refreshed" timestamp live every 30s
  useEffect(() => {
    const tickId = window.setInterval(() => {
      setNowTick(Date.now());
    }, 30_000);
    return () => window.clearInterval(tickId);
  }, []);

  const fetchNews = useCallback(
    async (forceRefresh = false) => {
      try {
        if (forceRefresh) {
          setIsRefreshing(true);
          setRefreshNotice(null);
        }
        const url = forceRefresh ? `/api/news?refresh=1&t=${Date.now()}` : '/api/news';
        const res = await fetch(url, forceRefresh ? { cache: 'no-store' } : undefined);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: NewsFeedResponse = await res.json();

        const effectiveCap =
          typeof data.maxArticles === 'number' && data.maxArticles > 0
            ? data.maxArticles
            : maxArticlesRef.current;

        const effectiveMaxAgeDays =
          typeof data.maxAgeDays === 'number' && data.maxAgeDays > 0
            ? data.maxAgeDays
            : maxAgeDaysRef.current;

        maxArticlesRef.current = effectiveCap;
        maxAgeDaysRef.current = effectiveMaxAgeDays;
        setMaxArticles(effectiveCap);
        setMaxAgeDays(effectiveMaxAgeDays);

        if (Array.isArray(data.topics) && data.topics.length > 0) {
          setTopics(data.topics);
        }
        if (Array.isArray(data.people)) {
          setPeople(data.people);
        }
        if (typeof data.refreshIntervalMinutes === 'number' && data.refreshIntervalMinutes > 0) {
          setRefreshIntervalMinutes(data.refreshIntervalMinutes);
        }
        if (typeof data.readerProfile === 'string' && data.readerProfile.trim()) {
          setReaderProfile(data.readerProfile.trim());
        }

        const incomingArticles = Array.isArray(data.articles)
          ? data.articles
              .filter((a) => isWithinMaxAge(a.publishedIso, effectiveMaxAgeDays))
              .sort((a, b) => {
                const diff = Date.parse(b.publishedIso) - Date.parse(a.publishedIso);
                return Number.isNaN(diff) ? 0 : diff;
              })
              .slice(0, effectiveCap)
          : [];

        const prevIds = prevArticleIdsRef.current;
        const newStoriesCount = incomingArticles.filter((a) => !prevIds.has(a.id)).length;
        prevArticleIdsRef.current = new Set(incomingArticles.map((a) => a.id));

        const nowIso = new Date().toISOString();
        setArticles(incomingArticles);
        setActiveSources(Array.isArray(data.activeSources) ? data.activeSources : []);
        setLastFetchedAt(forceRefresh ? nowIso : data.fetchedAt || nowIso);
        setNowTick(Date.now());

        if (forceRefresh) {
          if (newStoriesCount > 0) {
            showRefreshNotice({
              type: 'updated',
              message: `${newStoriesCount} new ${newStoriesCount === 1 ? 'story' : 'stories'} loaded`,
            });
          } else {
            showRefreshNotice({
              type: 'current',
              message: `Up to date · ${incomingArticles.length}/${effectiveCap} stories`,
            });
          }
        }
      } catch {
        setArticles((prev) => {
          if (prev.length > 0) return prev.slice(0, maxArticlesRef.current);
          const fallback = FALLBACK_ARTICLES.slice(0, maxArticlesRef.current);
          prevArticleIdsRef.current = new Set(fallback.map((a) => a.id));
          return fallback;
        });
        if (forceRefresh) {
          showRefreshNotice({
            type: 'error',
            message: 'Unable to refresh live wire right now',
          });
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [showRefreshNotice]
  );

  // Initial load on mount
  useEffect(() => {
    fetchNews(false);
  }, [fetchNews]);

  // Config-driven automatic refresh cycle
  useEffect(() => {
    const intervalMs = Math.max(1, refreshIntervalMinutes) * 60 * 1000;
    const intervalId = window.setInterval(() => {
      fetchNews(false);
    }, intervalMs);
    return () => window.clearInterval(intervalId);
  }, [fetchNews, refreshIntervalMinutes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READ_KEY, JSON.stringify(readIds.slice(0, MAX_STORED_READ_IDS)));
    } catch {
      // Ignore storage write errors
    }
  }, [readIds]);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#121210' : '#174D36');
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleMarkAsRead = useCallback((id: string) => {
    setReadIds((prev) =>
      prev.includes(id) ? prev : [id, ...prev].slice(0, MAX_STORED_READ_IDS)
    );
  }, []);

  const handleToggleRead = useCallback((id: string) => {
    setReadIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [id, ...prev].slice(0, MAX_STORED_READ_IDS)
    );
  }, []);

  const handleMarkAllRead = useCallback((ids: string[]) => {
    setReadIds((prev) => {
      const existing = new Set(prev);
      const newlyRead = ids.filter((id) => !existing.has(id));
      if (newlyRead.length === 0) return prev;
      return [...newlyRead, ...prev].slice(0, MAX_STORED_READ_IDS);
    });
  }, []);

  const handleAddArticle = (article: Article) => {
    setUserSubmittedArticles((prev) => [article, ...prev]);
  };

  // Always sort strictly newest-first everywhere
  const allArticles = useMemo(
    () =>
      [...userSubmittedArticles, ...articles]
        .filter((a) => isWithinMaxAge(a.publishedIso, maxAgeDays))
        .sort((a, b) => {
          const diff = Date.parse(b.publishedIso) - Date.parse(a.publishedIso);
          return Number.isNaN(diff) ? 0 : diff;
        })
        .slice(0, maxArticles),
    [userSubmittedArticles, articles, maxAgeDays, maxArticles]
  );

  const savedArticles = useMemo(
    () => allArticles.filter((a) => savedIds.includes(a.id)),
    [allArticles, savedIds]
  );

  const lastRefreshedText = useMemo(() => {
    if (!lastFetchedAt) return 'Last refreshed: Syncing…';
    const rel = formatRelativeTime(lastFetchedAt, nowTick);
    const clock = new Date(lastFetchedAt).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `Last refreshed: ${rel} · ${clock}`;
  }, [lastFetchedAt, nowTick]);

  const lastRefreshedExact = useMemo(
    () => (lastFetchedAt ? `Last refreshed ${formatFullDate(lastFetchedAt)}` : 'Syncing live feeds…'),
    [lastFetchedAt]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] dark:bg-[#121210] text-[#141414] dark:text-[#F2EFE7] transition-colors duration-200">
      <Masthead
        activeCategory={activeCategory}
        topics={topics}
        articleCount={allArticles.length}
        maxArticles={maxArticles}
        maxAgeDays={maxAgeDays}
        refreshIntervalMinutes={refreshIntervalMinutes}
        readerProfile={readerProfile}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        savedCount={savedIds.length}
        onOpenSaved={() => setIsSavedOpen(true)}
        onOpenSubmit={() => setIsSubmitOpen(true)}
        lastUpdatedText={lastRefreshedText}
        lastUpdatedExact={lastRefreshedExact}
        isRefreshing={isRefreshing}
        refreshNotice={refreshNotice}
        onManualRefresh={() => fetchNews(true)}
        activeSourcesCount={activeSources.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <SectionPage
                articles={allArticles}
                topics={topics}
                people={people}
                maxArticles={maxArticles}
                maxAgeDays={maxAgeDays}
                refreshIntervalMinutes={refreshIntervalMinutes}
                readerProfile={readerProfile}
                searchQuery={searchQuery}
                savedIds={savedIds}
                readIds={readIds}
                onToggleSave={handleToggleSave}
                onToggleRead={handleToggleRead}
                onMarkAllRead={handleMarkAllRead}
                onOpenSubmit={() => setIsSubmitOpen(true)}
                onManualRefresh={() => fetchNews(true)}
                isLoading={isLoading}
                isRefreshing={isRefreshing}
                activeSources={activeSources}
                onCategoryChange={setActiveCategory}
              />
            }
          />
          <Route
            path="/section/:category"
            element={
              <SectionPage
                articles={allArticles}
                topics={topics}
                people={people}
                maxArticles={maxArticles}
                maxAgeDays={maxAgeDays}
                refreshIntervalMinutes={refreshIntervalMinutes}
                readerProfile={readerProfile}
                searchQuery={searchQuery}
                savedIds={savedIds}
                readIds={readIds}
                onToggleSave={handleToggleSave}
                onToggleRead={handleToggleRead}
                onMarkAllRead={handleMarkAllRead}
                onOpenSubmit={() => setIsSubmitOpen(true)}
                onManualRefresh={() => fetchNews(true)}
                isLoading={isLoading}
                isRefreshing={isRefreshing}
                activeSources={activeSources}
                onCategoryChange={setActiveCategory}
              />
            }
          />
          <Route
            path="/article/:slug"
            element={
              <ArticleReader
                articles={allArticles}
                topics={topics}
                refreshIntervalMinutes={refreshIntervalMinutes}
                readerProfile={readerProfile}
                isLoading={isLoading}
                savedIds={savedIds}
                readIds={readIds}
                onToggleSave={handleToggleSave}
                onMarkAsRead={handleMarkAsRead}
                onToggleRead={handleToggleRead}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <Footer
        topics={topics}
        maxArticles={maxArticles}
        maxAgeDays={maxAgeDays}
        refreshIntervalMinutes={refreshIntervalMinutes}
        readerProfile={readerProfile}
        activeSources={activeSources}
      />

      <SubmitStoryModal
        isOpen={isSubmitOpen}
        topics={topics}
        onClose={() => setIsSubmitOpen(false)}
        onAddArticle={handleAddArticle}
      />

      <SavedDrawer
        isOpen={isSavedOpen}
        onClose={() => setIsSavedOpen(false)}
        savedArticles={savedArticles}
        readIds={readIds}
        onRemoveSave={handleToggleSave}
      />
    </div>
  );
}

export default App;
