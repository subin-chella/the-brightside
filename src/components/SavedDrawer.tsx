import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Trash2, User, X } from 'lucide-react';
import { Article } from '../types';
import { formatRelativeTime } from '../data/articles';

interface SavedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedArticles: Article[];
  readIds: string[];
  onRemoveSave: (id: string) => void;
}

export const SavedDrawer: React.FC<SavedDrawerProps> = ({
  isOpen,
  onClose,
  savedArticles,
  readIds,
  onRemoveSave,
}) => {
  if (!isOpen) return null;

  const readSet = new Set(readIds);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 dark:bg-black/70 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-[#FAF9F5] dark:bg-[#121210] border-l border-[#141414] dark:border-[#3A3832] h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#141414] dark:border-[#2E2D28] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#1B5E42] dark:text-[#46B987]" />
            <h2 className="text-sm uppercase tracking-[0.12em] font-bold text-[#141414] dark:text-[#F2EFE7]">
              Saved Reading List
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#55524C] dark:text-[#B3AEA4] hover:text-[#141414] dark:hover:text-[#F2EFE7] cursor-pointer"
            aria-label="Close saved list"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {savedArticles.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-headline text-lg font-semibold text-[#141414] dark:text-[#F2EFE7]">
                Your reading list is empty
              </p>
              <p className="text-xs text-[#55524C] dark:text-[#B3AEA4] mt-2 leading-relaxed">
                Bookmark any AI, engineering, startup, or policy briefing to revisit it later.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#DCD7CC] dark:divide-[#2E2D28]">
              {savedArticles.map((article) => {
                const isRead = readSet.has(article.id);
                return (
                  <div
                    key={article.id}
                    data-read={isRead ? 'true' : 'false'}
                    className="py-4 first:pt-0 flex items-start gap-3"
                  >
                    <Link
                      to={`/article/${article.slug}`}
                      onClick={onClose}
                      className="flex-1 text-left group focus:outline-none block"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {isRead ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#EAE5DA] dark:bg-[#242420] text-[#55524C] dark:text-[#B3AEA4] border border-[#DCD7CC] dark:border-[#2E2D28]">
                            <Check className="w-2.5 h-2.5" />
                            Read
                          </span>
                        ) : (
                          <span
                            className="w-2 h-2 rounded-full bg-[#1B5E42] dark:bg-[#46B987] shrink-0"
                            title="Unread"
                          />
                        )}
                        <p className="text-[10.5px] uppercase tracking-[0.12em] font-semibold text-[#1B5E42] dark:text-[#46B987]">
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
                        className={`font-headline text-base font-bold leading-snug group-hover:text-[#1B5E42] dark:group-hover:text-[#46B987] transition-colors ${
                          isRead
                            ? 'text-[#6B675E] dark:text-[#8F8A80]'
                            : 'text-[#141414] dark:text-[#F2EFE7]'
                        }`}
                      >
                        {article.headline}
                      </h3>
                      <p className="text-[11px] text-[#6B675E] dark:text-[#8F8A80] mt-1.5">
                        {article.sourceName} · {formatRelativeTime(article.publishedIso)}
                      </p>
                    </Link>
                    <button
                      type="button"
                      onClick={() => onRemoveSave(article.id)}
                      className="p-1.5 text-[#8A857C] dark:text-[#8F8A80] hover:text-[#141414] dark:hover:text-[#F2EFE7] cursor-pointer"
                      aria-label="Remove saved story"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
