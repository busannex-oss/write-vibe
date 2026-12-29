import React from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";

// Admin-only: subscriber records are not readable by other users.
export default function SubscriberList({ book }) {
  const active = useQuery({
    queryKey: ["subscriberCount", book.id],
    queryFn: () => base44.entities.NewsletterSubscriber.count({ book_id: book.id, status: "active" }),
  });
  const list = useInfiniteQuery({
    queryKey: ["subscribers", book.id],
    queryFn: ({ pageParam }) => base44.entities.NewsletterSubscriber.filter(
      { book_id: book.id, status: "active" }, { sort: "-created_date", limit: 10, cursor: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: (page) => (page.has_more ? page.next_cursor : undefined),
  });
  const rows = list.data?.pages.flatMap((p) => p.items) || [];

  return (
    <div className="space-y-2 rounded-xl border border-white/10 p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-white">
        <Users className="h-4 w-4 text-amber-400" />{book.title} readers ({active.data ?? "…"} confirmed)
      </p>
      {(list.isError || active.isError) && <p role="alert" className="text-sm text-red-300">Couldn't load subscribers.</p>}
      {list.isSuccess && rows.length === 0 && <p className="text-sm text-white/40">No confirmed subscribers yet.</p>}
      <ul className="space-y-1 text-sm text-white/60">
        {rows.map((s) => <li key={s.id} className="break-all">{s.name ? `${s.name} · ` : ""}{s.email}</li>)}
      </ul>
      {list.hasNextPage && (
        <Button variant="ghost" size="sm" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>Load more</Button>
      )}
    </div>
  );
}