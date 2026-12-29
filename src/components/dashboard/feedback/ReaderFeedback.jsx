import React, { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Loader2, MessageSquareQuote } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import FeedbackItem from "./FeedbackItem";

export default function ReaderFeedback() {
  const [showAddressed, setShowAddressed] = useState(false);
  const [limit, setLimit] = useState(10);
  const view = showAddressed ? "addressed" : "open";

  const { data, isLoading, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ["readerFeedback", view, limit],
    queryFn: async () => (await base44.functions.invoke("readerFeedback", { view, limit })).data,
    placeholderData: keepPreviousData,
  });

  const total = data?.[view] || 0;

  return (
    <section aria-label="Reader feedback" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-serif text-xl text-white">
          <MessageSquareQuote className="h-5 w-5 text-amber-400" />Reader feedback
          {data && <span className="font-sans text-sm text-white/40">{data.open} open</span>}
        </h2>
        <label className="flex items-center gap-2 text-sm text-white/60">
          <Switch checked={showAddressed} onCheckedChange={(on) => { setShowAddressed(on); setLimit(10); }} />
          Show addressed{data ? ` (${data.addressed})` : ""}
        </label>
      </div>

      {isLoading || (isPlaceholderData && limit === 10) ? (
        <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-amber-400" /></div>
      ) : isError ? (
        <div className="py-6 text-center">
          <p role="alert" className="mb-2 text-sm text-red-300">Feedback couldn't load.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : data.items.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/40">
          {showAddressed ? "Nothing marked as addressed yet." : "No open feedback. You're all caught up."}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-white/10">
            {data.items.map((item) => (
              <FeedbackItem key={`${item.source}-${item.id}`} item={item} addressed={showAddressed} />
            ))}
          </ul>
          {total > data.items.length && limit < 500 && (
            <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => setLimit(limit + 10)}>Load more</Button>
          )}
        </>
      )}
    </section>
  );
}