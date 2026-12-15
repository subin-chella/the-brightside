import React from 'react';
import { Link } from 'react-router-dom';
import { TopicMeta } from '../types';
import { buildCategories } from '../data/articles';

interface FooterProps {
  topics: TopicMeta[];
  maxArticles: number;
  maxAgeDays: number;
  refreshIntervalMinutes: number;
  readerProfile: string;
  activeSources: string[];
}

export const Footer: React.FC<FooterProps> = ({
  topics,
  maxArticles,
  maxAgeDays,
  refreshIntervalMinutes,
  readerProfile,
  activeSources,
}) => {
  const categories = buildCategories(topics);

  return (
    <footer className="bg-[#FAF9F5] dark:bg-[#121210] double-rule-top mt-8 transition-colors duration-200">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#DCD7CC] dark:border-[#2E2D28]">
          {/* Masthead Summary */}
          <div className="md:col-span-5">
            <Link to="/" className="text-left focus:outline-none inline-block">
              <p className="font-masthead text-3xl font-bold text-[#141414] dark:text-[#F2EFE7]">
                THE BRIGHTSIDE
              </p>
            </Link>
            <p className="text-xs text-[#55524C] dark:text-[#B3AEA4] mt-3 leading-relaxed max-w-sm">
              A calm, config-driven briefing curated for {readerProfile}s — filtering exclusively
              for positive, constructive progress across your chosen beats, capped at {maxArticles}{' '}
              stories and refreshed every {refreshIntervalMinutes} minutes.
            </p>
          </div>

          {/* Dynamic Sections */}
          <div className="md:col-span-4">
            <h4 className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7] mb-3">
              Configured Sections
            </h4>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs text-[#55524C] dark:text-[#B3AEA4]">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={cat.id === 'all' ? '/' : `/section/${cat.id}`}
                    className="hover:text-[#1B5E42] dark:hover:text-[#46B987] hover:underline"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Active Wire Sources */}
          <div className="md:col-span-3">
            <h4 className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#141414] dark:text-[#F2EFE7] mb-3">
              Active Wire Sources
            </h4>
            {activeSources.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-[#55524C] dark:text-[#B3AEA4]">
                {activeSources.slice(0, 8).map((source) => (
                  <li key={source} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B5E42] dark:bg-[#46B987] shrink-0" />
                    <span className="truncate">{source}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#55524C] dark:text-[#B3AEA4] leading-relaxed">
                Driven dynamically by{' '}
                <code className="text-[#141414] dark:text-[#F2EFE7]">news.config.json</code>.
                Adjust topics, people, or cap anytime and click Refresh.
              </p>
            )}
          </div>
        </div>

        {/* Colophon Bottom Line */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-[#6B675E] dark:text-[#8F8A80]">
          <p>© {new Date().getFullYear()} The Brightside. All rights reserved.</p>
          <p>
            Positive {readerProfile} Briefing · Max {maxArticles} Stories · Last {maxAgeDays}d ·{' '}
            {refreshIntervalMinutes}-Minute Wire
          </p>
        </div>
      </div>
    </footer>
  );
};
