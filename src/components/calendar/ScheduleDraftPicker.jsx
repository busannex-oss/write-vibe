import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CalendarPlus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { calendarEventsKey } from "@/components/calendar/useCalendarEvents";

const CHANNELS = ["Facebook", "Instagram", "LinkedIn", "X", "Google Business Profile", "Other"];
const selectClass = "block w-full rounded-md border px-3 py-2 text-sm";

// Puts an already-drafted newsletter or social post on the selected calendar day.
export default function ScheduleDraftPicker({ book, selectedDay }) {
  const [draftId, setDraftId] = useState("");
  const [channel, setChannel] = useState(CHANNELS[0]);
  const client = useQueryClient();

  const drafts = useQuery({
    queryKey: ["newsletterDrafts", book.id, "schedule"],
    queryFn: async () => {
      const options = { sort: "-created_date", limit: 50 };
      const [newsletters, posts] = await Promise.all([
        base44.entities.NewsletterDraft.filter({ book_id: book.id }, options),
        base44.entities.SocialPost.filter({ status: "queued", $or: [{ book_id: book.id }, { book_id: { $exists: false } }] }, options),
      ]);
      return [
        ...newsletters.items.map((n) => ({ id: n.id, newsletter: true, text: n.subject })),
        ...posts.items.map((p) => ({
          id: p.id, text: p.caption,
          channel: CHANNELS.find((c) => c.toLowerCase() === p.platforms?.[0]),
        })),
      ];
    },
  });

  const draft = drafts.data?.find((d) => d.id === draftId);
  const schedule = useMutation({
    mutationFn: () => base44.entities.SocialPostPlan.create({
      planned_date: selectedDay,
      channel: draft.newsletter ? "Newsletter" : channel,
      caption: draft.text.slice(0, 2000),
      book_id: book.id,
      ...(draft.newsletter && { newsletter_id: draft.id }),
    }),
    onSuccess: async () => {
      setDraftId("");
      await client.invalidateQueries({ queryKey: calendarEventsKey });
    },
  });

  const choose = (id) => {
    setDraftId(id);
    setChannel(drafts.data.find((d) => d.id === id)?.channel || CHANNELS[0]);
  };

  const options = (newsletter) => drafts.data?.filter((d) => !!d.newsletter === newsletter)
    .map((d) => <option key={d.id} value={d.id}>{d.text.slice(0, 70)}</option>);

  return (
    <div className="space-y-2 rounded-xl border border-white/10 p-4">
      <p className="text-sm font-medium text-white">Schedule a draft</p>
      {drafts.isSuccess && drafts.data.length === 0 ? (
        <p className="text-sm text-white/45">No drafts yet. Draft a newsletter above first.</p>
      ) : (
        <>
          <select aria-label="Draft" className={selectClass} value={draftId} disabled={drafts.isLoading} onChange={(e) => choose(e.target.value)}>
            <option value="">{drafts.isLoading ? "Loading drafts…" : "Choose a draft"}</option>
            <optgroup label="Newsletters">{options(true)}</optgroup>
            <optgroup label="Social posts">{options(false)}</optgroup>
          </select>
          {draft && !draft.newsletter && (
            <>
              <select aria-label="Platform" className={selectClass} value={channel} onChange={(e) => setChannel(e.target.value)}>
                {CHANNELS.map((c) => <option key={c}>{c}</option>)}
              </select>
              <p className="text-xs text-amber-300">This post is also in the daily auto-post queue, which may publish it before this date.</p>
            </>
          )}
          <Button className="w-full" disabled={!draft || schedule.isPending} onClick={() => schedule.mutate()}>
            {schedule.isPending ? <Loader2 className="animate-spin" /> : <CalendarPlus />}
            Schedule on {format(parseISO(selectedDay), "MMM d")}
          </Button>
        </>
      )}
      {(drafts.isError || schedule.isError) && <p role="alert" className="text-sm text-red-300">Something went wrong. Try again.</p>}
    </div>
  );
}