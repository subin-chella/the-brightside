import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { FALLBACK_ARTICLES } from './data/articles';
import { Article, CategoryId, NewsFeedResponse } from './types';
import { Masthead } from './components/Masthead';
import { FrontPage } from './components/FrontPage';
import { ArticleReader } from './components/ArticleReader';
import { SubmitStoryModal } from './components/SubmitStoryModal';
import { SavedDrawer } from './components/SavedDrawer';
import { Footer } from './components/Footer';

const STORAGE_SAVED_KEY = 'vidiyal_saved_articles';
const REFRESH_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

const VALID_CATEGORIES = new Set<CategoryId>([
  'all',
  'environment',
  'science',
  'innovation',
  'community',
  'culture',
  'world',
]);

function SectionPage({
  articles,
  searchQuery,
  savedIds,
  onToggleSave,
  onOpenSubmit,
  isLoading,
  activeSources,
  onCategoryChange,
}: {
  articles: Article[];
  searchQuery: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenSubmit: () => void;
  isLoading: boolean;
  activeSources: string[];
  onCategoryChange: (cat: CategoryId) => void;
}) {
  const { category } = useParams<{ category: string }>();
  const resolvedCategory: CategoryId =
    category && VALID_CATEGORIES.has(category as CategoryId)
      ? (category as CategoryId)
      : 'all';

  useEffect(() => {
    onCategoryChange(resolvedCategory);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resolvedCategory, onCategoryChange]);

  return (
    <FrontPage
      articles={articles}
      activeCategory={resolvedCategory}
      searchQuery={searchQuery}
      savedIds={savedIds}
      onToggleSave={onToggleSave}
      onOpenSubmit={onOpenSubmit}
      isLoading={isLoading}
      activeSources={activeSources}
    />
  );
}

export function App() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [userSubmittedArticles, setUserSubmittedArticles] = useState<Article[]>([]);
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isSavedOpen, setIsSavedOpen] = useState(false);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const fetchNews = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setIsRefreshing(true);
      const url = forceRefresh ? '/api/news?refresh=1' : '/api/news';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: NewsFeedResponse = await res.json();
      if (data.articles && data.articles.length > 0) {
        setArticles(data.articles);
        setActiveSources(data.activeSources || []);
        setLastFetchedAt(data.fetchedAt);
      } else {
        setArticles((prev) => (prev.length > 0 ? prev : FALLBACK_ARTICLES));
      }
    } catch {
      setArticles((prev) => (prev.length > 0 ? prev : FALLBACK_ARTICLES));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load + automatic 30-minute refresh cycle
  useEffect(() => {
    fetchNews(false);
    const intervalId = window.setInterval(() => {
      fetchNews(false);
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [fetchNews]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
  }, [savedIds]);

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddArticle = (article: Article) => {
    setUserSubmittedArticles((prev) => [article, ...prev]);
  };

  const allArticles = [...userSubmittedArticles, ...articles];
  const savedArticles = allArticles.filter((a) => savedIds.includes(a.id));

  const lastUpdatedText = lastFetchedAt
    ? `Updated ${new Date(lastFetchedAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : 'Syncing live feeds…';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#141414]">
      <Masthead
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        savedCount={savedIds.length}
        onOpenSaved={() => setIsSavedOpen(true)}
        onOpenSubmit={() => setIsSubmitOpen(true)}
        lastUpdatedText={lastUpdatedText}
        isRefreshing={isRefreshing}
        onManualRefresh={() => fetchNews(true)}
        activeSourcesCount={activeSources.length}
      />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <SectionPage
                articles={allArticles}
                searchQuery={searchQuery}
                savedIds={savedIds}
                onToggleSave={handleToggleSave}
                onOpenSubmit={() => setIsSubmitOpen(true)}
                isLoading={isLoading}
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
                searchQuery={searchQuery}
                savedIds={savedIds}
                onToggleSave={handleToggleSave}
                onOpenSubmit={() => setIsSubmitOpen(true)}
                isLoading={isLoading}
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
                isLoading={isLoading}
                savedIds={savedIds}
                onToggleSave={handleToggleSave}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <Footer activeSources={activeSources} />

      <SubmitStoryModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        onAddArticle={handleAddArticle}
      />

      <SavedDrawer
        isOpen={isSavedOpen}
        onClose={() => setIsSavedOpen(false)}
        savedArticles={savedArticles}
        onRemoveSave={handleToggleSave}
      />
    </div>
  );
}

export default App;
