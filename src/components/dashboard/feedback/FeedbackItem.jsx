import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Check, Loader2, Reply, RotateCcw, Star } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SOURCE = {
  note: { label: "Manuscript comment", shown: "Shown under the comment in your manuscript", link: (i) => `/BookEditor?id=${i.parent_id}` },
  review: { label: "Review", shown: "Shown publicly on your book page", link: (i) => `/BookWebsite?id=${i.parent_id}` },
  blog: { label: "Blog comment", shown: "Shown publicly under the comment", link: (i) => `/BlogPost?slug=${encodeURIComponent(i.parent_slug || "")}` },
};

export default function FeedbackItem({ item, addressed }) {
  const queryClient = useQueryClient();
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState(item.reply);
  const source = SOURCE[item.source];

  const update = useMutation({
    mutationFn: (changes) =>
      base44.functions.invoke("readerFeedback", { action: "update", source: item.source, id: item.id, ...changes }),
    onSuccess: () => {
      setReplying(false);
      return queryClient.invalidateQueries({ queryKey: ["readerFeedback"] });
    },
  });

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/40">
        <span className="text-sm font-medium text-white">{item.name}</span>
        {item.rating && (
          <span className="flex items-center gap-0.5 text-amber-400"><Star className="h-3 w-3 fill-current" />{item.rating}</span>
        )}
        <span>{source.label} on</span>
        <Link to={source.link(item)} className="text-amber-300 hover:underline">
          {item.parent_title}{item.chapter_number ? `, chapter ${item.chapter_number}` : ""}
        </Link>
        <span>· {formatDistanceToNow(new Date(item.date), { addSuffix: true })}</span>
        {item.pending && <span className="text-yellow-300">· Awaiting approval</span>}
      </div>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-white/75">{item.text}</p>
      {item.reply && !replying && (
        <p className="mt-2 whitespace-pre-wrap border-l-2 border-amber-500/50 pl-3 text-sm text-white/55">Your reply: {item.reply}</p>
      )}

      {replying && (
        <div className="mt-2 space-y-2">
          <Textarea autoFocus aria-label="Your reply" value={text} maxLength={2000} rows={3} onChange={(e) => setText(e.target.value)} />
          <p className="text-xs text-white/35">{source.shown}.</p>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {replying ? (
          <>
            <Button size="sm" disabled={update.isPending || (!text.trim() && !item.reply)}
              onClick={() => update.mutate({ reply: text })} className="bg-amber-500 text-slate-950 hover:bg-amber-400">
              {update.isPending && <Loader2 className="animate-spin" />}Save reply
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setReplying(false); setText(item.reply); }}>Cancel</Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => setReplying(true)}><Reply />{item.reply ? "Edit reply" : "Reply"}</Button>
            <Button size="sm" variant="ghost" disabled={update.isPending} onClick={() => update.mutate({ addressed: !addressed })}>
              {addressed ? <RotateCcw /> : <Check />}{addressed ? "Reopen" : "Mark addressed"}
            </Button>
          </>
        )}
      </div>
      {update.isError && <p role="alert" className="mt-1 text-xs text-red-300">That didn't save. Please try again.</p>}
    </li>
  );
}