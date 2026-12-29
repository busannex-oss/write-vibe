import React, { useState } from "react";
import { addMonths, format, parseISO, startOfMonth, startOfToday } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import CalendarMonthGrid from "@/components/calendar/CalendarMonthGrid";
import DayEventList from "@/components/calendar/DayEventList";
import ScheduleDraftPicker from "@/components/calendar/ScheduleDraftPicker";
import SocialPostPlanDialog from "@/components/calendar/SocialPostPlanDialog";
import useCalendarEvents from "@/components/calendar/useCalendarEvents";
import { dayKey } from "@/lib/publishingTimeline";

export default function MarketingCalendar({ book }) {
  const [month, setMonth] = useState(startOfToday);
  const [selectedDay, setSelectedDay] = useState(() => dayKey(startOfToday()));
  const [editing, setEditing] = useState(null);
  const calendar = useCalendarEvents(month);
  const selectDate = (date) => { setMonth(parseISO(date)); setSelectedDay(date); };
  const moveMonth = (offset) => selectDate(dayKey(startOfMonth(addMonths(month, offset))));

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-white"><CalendarDays className="h-4 w-4 text-amber-400" />Marketing calendar</h3>
          <p className="mt-1 text-sm text-white/45">Plan your posts and newsletters. Scheduling here doesn't send or publish them.</p>
        </div>
        <div className="flex items-center gap-1">
          <Button aria-label="Previous month" variant="ghost" size="icon" onClick={() => moveMonth(-1)}><ChevronLeft /></Button>
          <span className="w-32 text-center text-sm text-white">{format(month, "MMMM yyyy")}</span>
          <Button aria-label="Next month" variant="ghost" size="icon" onClick={() => moveMonth(1)}><ChevronRight /></Button>
        </div>
      </div>

      {calendar.isError && (
        <p role="alert" className="text-sm text-red-300">Couldn't load all calendar events. <button type="button" className="underline" onClick={() => calendar.refetch()}>Retry</button></p>
      )}
      {calendar.isPending ? <p role="status" className="py-8 text-center text-sm text-white/60">Loading calendar…</p> : (
        <>
          <CalendarMonthGrid month={month} eventsByDay={calendar.eventsByDay} selectedDay={selectedDay} onSelectDay={selectDate} />
          {calendar.hasNextPage && (
            <Button variant="outline" size="sm" disabled={calendar.isFetching} onClick={() => calendar.fetchNextPage()}>Load more events</Button>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <ScheduleDraftPicker book={book} selectedDay={selectedDay} />
              <Button variant="outline" className="w-full" onClick={() => setEditing({})}><Plus />Write a new social post</Button>
            </div>
            <DayEventList selectedDay={selectedDay} events={calendar.eventsByDay[selectedDay] || []} onEdit={(plan) => setEditing({ plan })} />
          </div>
        </>
      )}
      {editing && <SocialPostPlanDialog plan={editing.plan} selectedDay={selectedDay} onClose={() => setEditing(null)} onSaved={selectDate} />}
    </section>
  );
}