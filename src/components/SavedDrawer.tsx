import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, User, X } from 'lucide-react';
import { Article } from '../types';
import { formatRelativeTime } from '../data/articles';

interface SavedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedArticles: Article[];
  onRemoveSave: (id: string) => void;
}

export const SavedDrawer: React.FC<SavedDrawerProps> = ({
  isOpen,
  onClose,
  savedArticles,
  onRemoveSave,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-[#FAF9F5] border-l border-[#141414] h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#141414] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#1B5E42]" />
            <h2 className="text-sm uppercase tracking-[0.12em] font-bold text-[#141414]">
              Saved Reading List
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#55524C] hover:text-[#141414] cursor-pointer"
            aria-label="Close saved list"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {savedArticles.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-headline text-lg font-semibold text-[#141414]">
                Your reading list is empty
              </p>
              <p className="text-xs text-[#55524C] mt-2 leading-relaxed">
                Bookmark any AI, engineering, startup, or policy briefing to revisit it later.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#DCD7CC]">
              {savedArticles.map((article) => (
                <div key={article.id} className="py-4 first:pt-0 flex items-start gap-3">
                  <Link
                    to={`/article/${article.slug}`}
                    onClick={onClose}
                    className="flex-1 text-left group focus:outline-none block"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42]">
                        {article.kicker}
                      </p>
                      {article.matchedPerson && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#F2EFE7] text-[#A65E26]">
                          <User className="w-2.5 h-2.5" />
                          {article.matchedPerson}
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-base font-bold text-[#141414] leading-snug group-hover:text-[#1B5E42] transition-colors">
                      {article.headline}
                    </h3>
                    <p className="text-[11px] text-[#6B675E] mt-1.5">
                      {article.sourceName} · {formatRelativeTime(article.publishedIso)}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemoveSave(article.id)}
                    className="p-1.5 text-[#8A857C] hover:text-[#141414] cursor-pointer"
                    aria-label="Remove saved story"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
