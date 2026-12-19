import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { indexBookImages } from '@/components/book/bookImageIndex';

function useLinkedImages(entity, bookField, bookId) {
  return useInfiniteQuery({
    queryKey: ['book-images', entity, bookId],
    queryFn: ({ pageParam }) => base44.entities[entity].filter({ [bookField]: bookId }, { sort: '-created_date', limit: 50, cursor: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
}

export default function BookImageLibrary({ book, stages }) {
  const blog = useLinkedImages('BlogPost', 'related_book_id', book.id);
  const social = useLinkedImages('SocialPost', 'book_id', book.id);
  const rows = query => query.data?.pages.flatMap(page => page.items) ?? [];
  const groups = indexBookImages(book, rows(blog), rows(social));
  return (
    <section aria-label="Book image library" className="space-y-6">
      <header><h2 className="text-xl font-semibold">Image Library</h2>
        <p className="mt-1 break-all text-sm text-white/70">{book.title} · Book ID: {book.id}</p>
        <p className="mt-1 text-sm text-white/70">Saved images are grouped by where they’re used, even as your book moves through stages.</p></header>
      {stages.map(stage => (
        <section key={stage.id} aria-label={`${stage.label} images`} className="rounded-xl border border-white/10 p-4">
          <h3 className="mb-3 font-semibold">{stage.label}</h3>
          {!!groups.get(stage.id)?.size && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {[...groups.get(stage.id).values()].map(asset => <li key={asset.url} className="min-w-0 rounded-lg bg-white/5">
              <a href={asset.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg focus-visible:ring-2 focus-visible:ring-primary">
                <div className="aspect-[4/3] overflow-hidden rounded-t-lg bg-white/5"><img src={asset.url} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain" /></div>
                <span className="block break-words p-2 text-sm">{[...asset.labels].join(' · ')}</span>
              </a>
            </li>)}
          </ul>}
          {!groups.get(stage.id)?.size && (stage.id !== 'market' || [blog, social].every(q => q.isSuccess && !q.hasNextPage)) && <p className="text-sm text-white/60">No saved images in this stage.</p>}
          {stage.id === 'market' && [[blog, 'blog'], [social, 'social']].map(([query, source]) => <div key={source} className="mt-2 text-sm text-white/70">
            {query.isPending && <p role="status">Loading {source} images…</p>}
            {query.isError && <p role="alert">Couldn’t load {source} images. <button type="button" className="underline" onClick={() => query.isFetchNextPageError ? query.fetchNextPage() : query.refetch()}>Retry</button></p>}
            {query.hasNextPage && !query.isError && <Button size="sm" variant="outline" disabled={query.isFetching} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : `Load more ${source} images`}</Button>}
          </div>)}
        </section>
      ))}
    </section>
  );
}