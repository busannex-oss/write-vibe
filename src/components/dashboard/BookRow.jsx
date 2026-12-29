import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

const STAGES = ['draft', 'outline', 'writing', 'editing', 'cover_design', 'marketing', 'published'];

export default function BookRow({ book }) {
  const stage = Math.max(0, STAGES.indexOf(book.status));
  const words = (book.manuscript_chapters || []).reduce((sum, c) => sum + (c.word_count || 0), 0);

  return (
    <li>
      <Link to={createPageUrl(`BookEditor?id=${book.id}`)} className="group flex items-center gap-4 p-4 hover:bg-white/5">
        <div className="flex h-24 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-800 shadow-lg shadow-black/40">
          {book.front_cover_url
            ? <img src={book.front_cover_url} alt="" className="h-full w-full object-cover" />
            : <BookOpen className="h-5 w-5 text-white/30" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-serif text-lg text-white">{book.title || 'Untitled Book'}</h3>
          <p className="truncate text-xs text-white/40">
            {[book.category, `${words.toLocaleString()} words`].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-3 flex max-w-xs gap-1" aria-hidden="true">
            {STAGES.map((s, i) => <span key={s} className={cn('h-1 flex-1 rounded-full', i <= stage ? 'bg-amber-400' : 'bg-white/10')} />)}
          </div>
          <p className="mt-1.5 text-xs text-amber-300/80"><span className="capitalize">{STAGES[stage].replace('_', ' ')}</span> · step {stage + 1} of {STAGES.length}</p>
        </div>
        <span className="hidden items-center gap-1 text-sm text-white/40 group-hover:text-amber-300 sm:flex">
          Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}