import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Send, X } from 'lucide-react';
import { Article, TopicMeta } from '../types';
import { buildCategoryMap } from '../data/articles';

interface SubmitStoryModalProps {
  isOpen: boolean;
  topics: TopicMeta[];
  onClose: () => void;
  onAddArticle: (article: Article) => void;
}

export const SubmitStoryModal: React.FC<SubmitStoryModalProps> = ({
  isOpen,
  topics,
  onClose,
  onAddArticle,
}) => {
  const defaultCategory = topics[0]?.id || 'tech-updates';
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<string>(defaultCategory);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (topics.length > 0 && !topics.some((t) => t.id === category)) {
      setCategory(topics[0].id);
    }
  }, [topics, category]);

  if (!isOpen) return null;

  const categoryMap = buildCategoryMap(topics);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !summary.trim()) return;

    const slugBase = headline
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    const slug = `${slugBase || 'reader-story'}-${Date.now().toString(36).slice(-5)}`;

    const newArticle: Article = {
      id: slug,
      slug,
      category,
      kicker: `${categoryMap[category] || category} · Reader Dispatch`,
      headline: headline.trim(),
      standfirst: summary.trim(),
      dateline: (location.trim() || 'READER DESK').toUpperCase(),
      author: 'Engineering Reader',
      sourceName: 'The Brightside Reader Desk',
      sourceUrl: '',
      publishedIso: new Date().toISOString(),
      readTimeMinutes: 2,
      imageUrl:
        'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=85',
      imageCaption: `${headline.trim()} — Contributed via The Brightside Reader Desk.`,
      imageCredit: 'Source: Reader Contribution',
      body: [summary.trim()],
    };

    onAddArticle(newArticle);
    setCreatedSlug(slug);
  };

  const resetAndClose = () => {
    setHeadline('');
    setSummary('');
    setLocation('');
    setCreatedSlug(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/75 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF9F5] dark:bg-[#1B1B18] border border-[#141414] dark:border-[#3A3832] max-w-lg w-full p-6 sm:p-8 shadow-xl relative">
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-4 right-4 text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {createdSlug ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="w-10 h-10 text-[#1B5E42] dark:text-[#46B987] mx-auto mb-3" />
            <h3 className="font-headline text-2xl font-bold text-[#141414] dark:text-[#F2EFE7]">
              Your Positive Story Is Live!
            </h3>
            <p className="text-sm text-[#55524C] dark:text-[#B3AEA4] mt-2 leading-relaxed">
              We’ve added your constructive dispatch to today’s edition with its own permanent URL.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = `/article/${createdSlug}`;
                  resetAndClose();
                  navigate(target);
                }}
                className="px-5 py-2.5 bg-[#1B5E42] hover:bg-[#144832] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Open Story URL
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="px-5 py-2.5 bg-[#141414] dark:bg-[#F2EFE7] text-white dark:text-[#121210] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
              >
                Return to Front Page
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-[#1B5E42] dark:text-[#46B987] mb-1">
              Reader Desk
            </p>
            <h3 className="font-headline text-2xl font-bold text-[#141414] dark:text-[#F2EFE7]">
              Share a Constructive Story
            </h3>
            <p className="text-xs text-[#55524C] dark:text-[#B3AEA4] mt-1.5 leading-relaxed">
              Submit an uplifting engineering breakthrough, open-source milestone, startup win, or
              positive civic initiative.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141414] dark:text-[#F2EFE7] mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Bengaluru open-source team cuts inference latency by 45%"
                  className="w-full bg-white dark:bg-[#121210] border border-[#DCD7CC] dark:border-[#2E2D28] px-3.5 py-2 text-sm text-[#141414] dark:text-[#F2EFE7] placeholder:text-[#8A857C] dark:placeholder:text-[#8F8A80] focus:outline-none focus:border-[#141414] dark:focus:border-[#46B987]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#141414] dark:text-[#F2EFE7] mb-1">
                    Section
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white dark:bg-[#121210] border border-[#DCD7CC] dark:border-[#2E2D28] px-3 py-2 text-sm text-[#141414] dark:text-[#F2EFE7] focus:outline-none focus:border-[#141414] dark:focus:border-[#46B987]"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141414] dark:text-[#F2EFE7] mb-1">
                    City / Region
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Chennai, TN"
                    className="w-full bg-white dark:bg-[#121210] border border-[#DCD7CC] dark:border-[#2E2D28] px-3.5 py-2 text-sm text-[#141414] dark:text-[#F2EFE7] placeholder:text-[#8A857C] dark:placeholder:text-[#8F8A80] focus:outline-none focus:border-[#141414] dark:focus:border-[#46B987]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141414] dark:text-[#F2EFE7] mb-1">
                  Story Details
                </label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Share the key technical or civic takeaway of this positive story..."
                  className="w-full bg-white dark:bg-[#121210] border border-[#DCD7CC] dark:border-[#2E2D28] px-3.5 py-2 text-sm text-[#141414] dark:text-[#F2EFE7] placeholder:text-[#8A857C] dark:placeholder:text-[#8F8A80] focus:outline-none focus:border-[#141414] dark:focus:border-[#46B987] resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 text-xs font-semibold text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1B5E42] hover:bg-[#144832] dark:bg-[#247A56] dark:hover:bg-[#2D9368] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Publish Story
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
