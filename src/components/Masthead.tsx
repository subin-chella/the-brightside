import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, Check, Clock, Moon, RefreshCw, Search, Send, Sun, X } from 'lucide-react';
import { CategoryId, RefreshNotice, ThemeMode, TopicMeta } from '../types';
import { buildCategories } from '../data/articles';

interface MastheadProps {
  activeCategory: CategoryId;
  topics: TopicMeta[];
  articleCount: number;
  maxArticles: number;
  maxAgeDays: number;
  refreshIntervalMinutes: number;
  readerProfile: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  savedCount: number;
  onOpenSaved: () => void;
  onOpenSubmit: () => void;
  lastUpdatedText: string;
  lastUpdatedExact: string;
  isRefreshing: boolean;
  refreshNotice: RefreshNotice | null;
  onManualRefresh: () => void;
  activeSourcesCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Masthead: React.FC<MastheadProps> = ({
  activeCategory,
  topics,
  articleCount,
  maxArticles,
  maxAgeDays,
  refreshIntervalMinutes,
  readerProfile,
  searchQuery,
  onSearchChange,
  savedCount,
  onOpenSaved,
  onOpenSubmit,
  lastUpdatedText,
  lastUpdatedExact,
  isRefreshing,
  refreshNotice,
  onManualRefresh,
  activeSourcesCount,
  theme,
  onToggleTheme,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const categories = buildCategories(topics);
  const isDark = theme === 'dark';

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const refreshTooltip = isRefreshing
    ? 'Refreshing latest news…'
    : `Refresh latest news (${lastUpdatedExact})`;

  const themeLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <header className="bg-[#FAF9F5] dark:bg-[#121210] text-[#141414] dark:text-[#F2EFE7] transition-colors duration-200">
      {/* Top Utility Edition Bar */}
      <div className="border-b border-[#DCD7CC] dark:border-[#2E2D28]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 min-h-11 py-1.5 sm:py-0 sm:h-11 flex items-center justify-between gap-2 sm:gap-3 text-xs">
          {/* Left: Date, Prominent Last Refreshed & Edition Cap */}
          <div className="flex items-center gap-2 sm:gap-2.5 text-[#55524C] dark:text-[#B3AEA4] min-w-0">
            <span className="hidden md:inline-flex items-center gap-1.5 font-medium text-[#141414] dark:text-[#F2EFE7] shrink-0">
              <Sun className="w-3.5 h-3.5 text-[#A65E26] dark:text-[#E09A5B]" />
              {todayFormatted}
            </span>
            <span className="hidden md:inline text-[#C4BEB2] dark:text-[#3D3B34]">|</span>
            <span
              data-testid="last-refreshed-indicator"
              title={lastUpdatedExact}
              className="inline-flex items-center gap-1.5 text-[#1B5E42] dark:text-[#46B987] font-medium truncate"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#1B5E42] dark:bg-[#46B987] shrink-0" />
              <Clock className="w-3 h-3 shrink-0 hidden sm:inline" />
              <span className="truncate">{lastUpdatedText}</span>
            </span>
            <span className="hidden lg:inline text-[#C4BEB2] dark:text-[#3D3B34]">|</span>
            <span className="hidden lg:inline text-[#55524C] dark:text-[#B3AEA4] font-medium shrink-0">
              {articleCount} / {maxArticles} stories · Last {maxAgeDays}d
            </span>
            <span className="hidden xl:inline text-[#C4BEB2] dark:text-[#3D3B34]">|</span>
            <span className="hidden xl:inline text-[#6B675E] dark:text-[#8F8A80] shrink-0">
              Auto-refreshes every {refreshIntervalMinutes} min
            </span>
          </div>

          {/* Right: Refresh Notice, Saved, Submit, Theme Toggle, and Top-Rightmost Refresh Icon */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {refreshNotice && (
              <span
                role="status"
                aria-live="polite"
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium border ${
                  refreshNotice.type === 'error'
                    ? 'border-[#A65E26]/40 dark:border-[#E09A5B]/40 bg-[#A65E26]/10 dark:bg-[#E09A5B]/15 text-[#A65E26] dark:text-[#E09A5B]'
                    : 'border-[#1B5E42]/30 dark:border-[#46B987]/35 bg-[#1B5E42]/10 dark:bg-[#46B987]/15 text-[#1B5E42] dark:text-[#46B987]'
                }`}
              >
                {refreshNotice.type !== 'error' && <Check className="w-3 h-3 shrink-0" />}
                <span>{refreshNotice.message}</span>
              </span>
            )}

            <button
              type="button"
              onClick={onOpenSaved}
              className="inline-flex items-center gap-1.5 text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] transition-colors cursor-pointer px-1.5 py-1"
              title="Saved Stories"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden sm:inline font-medium">Saved</span>
              {savedCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#1B5E42] dark:bg-[#247A56] text-white text-[10px] font-semibold">
                  {savedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSubmit}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-[#1B5E42] hover:bg-[#144832] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white transition-colors font-medium text-[11px] tracking-wide cursor-pointer"
            >
              <Send className="w-3 h-3" />
              Share Good News
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeLabel}
              aria-pressed={isDark}
              title={themeLabel}
              data-testid="theme-toggle-button"
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] text-[#141414] dark:text-[#F2EFE7] hover:border-[#A65E26] dark:hover:border-[#E09A5B] hover:text-[#A65E26] dark:hover:text-[#E09A5B] hover:bg-[#A65E26]/5 dark:hover:bg-[#E09A5B]/10 focus:outline-none focus:ring-2 focus:ring-[#1B5E42]/40 dark:focus:ring-[#46B987]/40 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-[#E09A5B]" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Top-Rightmost Refresh Icon Button */}
            <button
              type="button"
              onClick={onManualRefresh}
              disabled={isRefreshing}
              aria-label="Refresh latest news"
              title={refreshTooltip}
              data-testid="top-right-refresh-button"
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm border border-[#DCD7CC] dark:border-[#2E2D28] bg-white dark:bg-[#1B1B18] text-[#141414] dark:text-[#F2EFE7] hover:border-[#1B5E42] dark:hover:border-[#46B987] hover:text-[#1B5E42] dark:hover:text-[#46B987] hover:bg-[#1B5E42]/5 dark:hover:bg-[#46B987]/10 focus:outline-none focus:ring-2 focus:ring-[#1B5E42]/40 dark:focus:ring-[#46B987]/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isRefreshing ? 'animate-spin text-[#1B5E42] dark:text-[#46B987]' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Refresh Feedback Strip */}
      {refreshNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`sm:hidden px-4 py-1.5 text-[11px] text-center font-medium border-b ${
            refreshNotice.type === 'error'
              ? 'border-[#A65E26]/30 dark:border-[#E09A5B]/35 bg-[#A65E26]/10 dark:bg-[#E09A5B]/15 text-[#A65E26] dark:text-[#E09A5B]'
              : 'border-[#1B5E42]/25 dark:border-[#46B987]/35 bg-[#1B5E42]/10 dark:bg-[#46B987]/15 text-[#1B5E42] dark:text-[#46B987]'
          }`}
        >
          {refreshNotice.message}
        </div>
      )}

      {/* Main Broadsheet Masthead */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-4">
          {/* Left Edition Note */}
          <div className="hidden md:block md:col-span-3 text-left">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#55524C] dark:text-[#B3AEA4] font-semibold">
              {readerProfile} Edition
            </p>
            <p className="text-xs text-[#55524C] dark:text-[#B3AEA4] mt-1 leading-relaxed">
              {articleCount} / {maxArticles} curated stories · {activeSourcesCount || topics.length}{' '}
              live feeds
            </p>
          </div>

          {/* Center Masthead Title */}
          <div className="md:col-span-6 text-center">
            <Link
              to="/"
              onClick={() => onSearchChange('')}
              className="group inline-flex flex-col items-center focus:outline-none"
            >
              <h1 className="font-masthead text-4xl sm:text-6xl font-bold text-[#141414] dark:text-[#F2EFE7] tracking-tight leading-none group-hover:opacity-85 transition-opacity">
                THE BRIGHTSIDE
              </h1>
              <p className="font-body italic text-xs sm:text-sm text-[#55524C] dark:text-[#B3AEA4] mt-2 tracking-wide">
                Positive &amp; Constructive News Briefing for {readerProfile}s
              </p>
            </Link>
          </div>

          {/* Right Editorial Charter Badge */}
          <div className="hidden md:flex md:col-span-3 justify-end">
            <div className="border border-[#DCD7CC] dark:border-[#2E2D28] bg-white/75 dark:bg-[#1B1B18] px-3.5 py-2 text-right">
              <p className="text-[10px] uppercase tracking-[0.13em] text-[#1B5E42] dark:text-[#46B987] font-semibold">
                Mood-Safe · Signal Only
              </p>
              <p className="text-xs text-[#141414] dark:text-[#F2EFE7] font-medium mt-0.5">
                Max {maxArticles} Stories · Last {maxAgeDays}d · Zero Outrage
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Section Navigation Bar */}
      <nav
        aria-label="Newspaper sections"
        className="sticky top-0 z-30 bg-[#FAF9F5]/95 dark:bg-[#121210]/95 backdrop-blur-sm border-t border-[#141414] dark:border-[#D8D3C8] double-rule-bottom"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-12">
            {/* Dynamic Categories from news.config.json / /api/news */}
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-1">
              {categories.map((cat) => {
                const to = cat.id === 'all' ? '/' : `/section/${cat.id}`;
                const isActive =
                  !location.pathname.startsWith('/article/') && activeCategory === cat.id;
                return (
                  <Link
                    key={cat.id}
                    to={to}
                    onClick={() => onSearchChange('')}
                    className={`relative px-2.5 sm:px-3 py-1.5 text-xs sm:text-[13px] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-[#141414] dark:text-[#F2EFE7] font-semibold'
                        : 'text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] font-medium'
                    }`}
                  >
                    {cat.label}
                    {isActive && (
                      <span className="absolute left-2.5 right-2.5 -bottom-[7px] h-[2px] bg-[#1B5E42] dark:bg-[#46B987]" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Search Toggle / Input */}
            <div className="flex items-center shrink-0">
              {searchOpen ? (
                <div className="flex items-center border-b border-[#141414] dark:border-[#D8D3C8] pb-0.5">
                  <Search className="w-3.5 h-3.5 text-[#55524C] dark:text-[#B3AEA4] mr-1.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      if (location.pathname.startsWith('/article/')) {
                        navigate('/');
                      }
                    }}
                    placeholder="Search AI, tech, people..."
                    autoFocus
                    className="w-36 sm:w-52 bg-transparent text-xs text-[#141414] dark:text-[#F2EFE7] placeholder:text-[#8A857C] dark:placeholder:text-[#8F8A80] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      setSearchOpen(false);
                    }}
                    className="text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] ml-1 cursor-pointer"
                    aria-label="Close search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] transition-colors cursor-pointer px-2 py-1"
                  aria-label="Search articles"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};
