import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { createPageUrl } from '@/utils';
import BookRow from '@/components/dashboard/BookRow';

const links = [['All books', 'Books'], ['Calendar', 'PublishingCalendar'], ['Checklist', 'PublicationChecklist']];

export default function BookShelf({ books, isLoading }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03]" aria-labelledby="book-shelf">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <h2 id="book-shelf" className="font-serif text-xl text-white">Your books</h2>
        <nav className="flex gap-4 text-xs text-white/50">
          {links.map(([label, page]) => <Link key={page} to={createPageUrl(page)} className="hover:text-amber-300">{label}</Link>)}
        </nav>
      </div>
      {isLoading ? <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-amber-400" />
        : books.length === 0 ? (
          <p className="p-10 text-center text-sm text-white/50">
            No books yet. <Link to={createPageUrl('CreateBook')} className="text-amber-300 underline">Start your first one</Link>.
          </p>
        ) : <ul className="divide-y divide-white/5">{books.map((book) => <BookRow key={book.id} book={book} />)}</ul>}
    </section>
  );
}