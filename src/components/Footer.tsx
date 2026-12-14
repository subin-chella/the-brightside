import React from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../data/articles';

interface FooterProps {
  activeSources: string[];
}

export const Footer: React.FC<FooterProps> = ({ activeSources }) => {
  return (
    <footer className="bg-[#FAF9F5] double-rule-top mt-8">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#DCD7CC]">
          {/* Masthead Summary */}
          <div className="md:col-span-5">
            <Link to="/" className="text-left focus:outline-none inline-block">
              <p className="font-masthead text-3xl font-bold text-[#141414]">THE BRIGHTSIDE</p>
            </Link>
            <p className="text-xs text-[#55524C] mt-3 leading-relaxed max-w-sm">
              An independent English broadsheet dedicated exclusively to verified positive news,
              solutions journalism, and stories of human resilience — refreshed automatically every
              30 minutes.
            </p>
          </div>

          {/* Sections */}
          <div className="md:col-span-4">
            <h4 className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#141414] mb-3">
              Sections
            </h4>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs text-[#55524C]">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={cat.id === 'all' ? '/' : `/section/${cat.id}`}
                    className="hover:text-[#1B5E42] hover:underline"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Live RSS Wire Sources */}
          <div className="md:col-span-3">
            <h4 className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#141414] mb-3">
              Positive RSS Wire
            </h4>
            <ul className="space-y-1.5 text-xs text-[#55524C]">
              {(activeSources.length > 0
                ? activeSources
                : [
                    'Good News Network',
                    'Reasons to be Cheerful',
                    'The Better India',
                    'The Optimist Daily',
                    'Happy Eco News',
                    'GoodGoodGood',
                    'MIT News',
                    'NASA',
                  ]
              ).map((source) => (
                <li key={source} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1B5E42]" />
                  <span>{source}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Colophon Bottom Line */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-[#6B675E]">
          <p>© {new Date().getFullYear()} The Brightside. All rights reserved.</p>
          <p>Constructive Journalism · Zero Outrage · Live 30-Minute Wire</p>
        </div>
      </div>
    </footer>
  );
};
