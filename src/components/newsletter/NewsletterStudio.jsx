import React, { useState } from "react";
import { format } from "date-fns";
import { Loader2, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import NewsletterDraftForm from "./NewsletterDraftForm";
import { useNewsletterDrafts } from "./useNewsletterDrafts";
import SubscriberList from "./SubscriberList";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export default function NewsletterStudio({ book }) {
  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState("");
  const { list, drafts, generate, save, remove } = useNewsletterDrafts(book, setSelectedId);
  const selected = drafts.find((d) => d.id === selectedId);
  const { data: user } = useQuery({ queryKey: ["user"], queryFn: () => base44.auth.me() });
  const error = list.error || generate.error || save.error || remove.error;

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div>
        <h3 className="flex items-center gap-2 font-semibold text-white"><Mail className="h-4 w-4 text-amber-400" />Newsletters</h3>
        <p className="mt-1 text-sm text-white/45">Draft from this book's details, then edit and keep them here.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label="Newsletter focus" placeholder="Focus (optional), e.g. introduce the main character"
          value={focus} onChange={(e) => setFocus(e.target.value)} />
        <Button onClick={() => generate.mutate(focus)} disabled={generate.isPending}>
          {generate.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}Draft newsletter
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-red-400">{error.response?.data?.error || error.message}</p>}

      {list.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-amber-500" /> : drafts.length === 0 ? (
        <p className="text-sm text-white/40">No saved newsletters yet.</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {drafts.map((d) => (
            <li key={d.id}>
              <button onClick={() => setSelectedId(d.id === selectedId ? null : d.id)} aria-expanded={d.id === selectedId}
                className={cn("flex w-full items-center justify-between gap-3 py-2 text-left text-sm",
                  d.id === selectedId ? "text-amber-300" : "text-white/70 hover:text-white")}>
                <span className="truncate">{d.subject}</span>
                <span className="shrink-0 text-xs text-white/35"><span className="mr-2 capitalize">{d.status || "draft"}</span>{format(new Date(d.created_date), "MMM d, yyyy")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {list.hasNextPage && (
        <Button variant="ghost" size="sm" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>Load more</Button>
      )}

      {selected && (
        <NewsletterDraftForm key={selected.id} draft={selected} saving={save.isPending} deleting={remove.isPending}
          onSave={(data) => save.mutate({ id: selected.id, data })} onDelete={() => remove.mutate(selected.id)} />
      )}

      {user?.role === "admin" && <SubscriberList book={book} />}
    </section>
  );
}