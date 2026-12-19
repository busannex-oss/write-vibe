import React, { useState } from "react";
import { addMonths, format, parseISO, startOfMonth, startOfToday } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarDays, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CalendarMonthGrid from "@/components/calendar/CalendarMonthGrid";
import DayEventList from "@/components/calendar/DayEventList";
import SocialPostPlanDialog from "@/components/calendar/SocialPostPlanDialog";
import useCalendarEvents from "@/components/calendar/useCalendarEvents";
import { dayKey, EVENT_STYLES } from "@/lib/publishingTimeline";

export default function PublishingCalendar() {
  const [month, setMonth] = useState(startOfToday);
  const [selectedDay, setSelectedDay] = useState(() => dayKey(startOfToday()));
  const [editing, setEditing] = useState(null);
  const calendar = useCalendarEvents(month);
  const selectDate = date => { setMonth(parseISO(date)); setSelectedDay(date); };
  const moveMonth = offset => selectDate(dayKey(startOfMonth(addMonths(month, offset))));

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
            <CalendarDays className="h-6 w-6 text-amber-400" />
            Publishing Calendar
          </h1>
          <p className="mt-1 text-sm text-white/60">See scheduled blog posts, planned social posts, and book launch dates in one timeline.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button aria-label="Previous month" variant="ghost" size="icon" onClick={() => moveMonth(-1)} className="text-white/60 hover:text-white hover:bg-white/10">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="w-24 text-center text-sm font-medium text-white sm:w-40">{format(month, "MMMM yyyy")}</span>
          <Button aria-label="Next month" variant="ghost" size="icon" onClick={() => moveMonth(1)} className="text-white/60 hover:text-white hover:bg-white/10">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => selectDate(dayKey(startOfToday()))} className="ml-2 border-white/10 text-white/70 hover:text-white">
            Today
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {Object.entries(EVENT_STYLES).map(([key, style]) => (
          <div key={key} className="flex items-center gap-2 text-xs text-white/50">
            <span className={cn("h-2 w-2 rounded-full", style.dot)} />
            {style.label}
          </div>
        ))}
      </div>

      {calendar.isPending && <p role="status" className="py-12 text-center text-sm text-white/60">Loading calendar…</p>}
      {calendar.isError && <p role="alert" className="mt-6 text-sm text-red-300">Couldn’t load all calendar events. <button type="button" className="underline" onClick={() => calendar.isFetchNextPageError ? calendar.fetchNextPage() : calendar.refetch()}>Retry</button></p>}
      {!calendar.isPending && (!calendar.isError || calendar.data) && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">
            <CalendarMonthGrid month={month} eventsByDay={calendar.eventsByDay} selectedDay={selectedDay} onSelectDay={selectDate} />
            {calendar.hasNextPage && !calendar.isError && <Button className="mt-3" variant="outline" disabled={calendar.isFetching} onClick={() => calendar.fetchNextPage()}>{calendar.isFetchingNextPage ? 'Loading…' : 'Load more events'}</Button>}
          </div>
          <div className="min-w-0 space-y-3">
            <Button className="w-full" onClick={() => setEditing({})}><Plus />Plan social post</Button>
            <DayEventList selectedDay={selectedDay} events={calendar.eventsByDay[selectedDay] || []} onEdit={plan => setEditing({ plan })} />
          </div>
        </div>
      )}
      {editing && <SocialPostPlanDialog plan={editing.plan} selectedDay={selectedDay} onClose={() => setEditing(null)} onSaved={selectDate} />}
    </div>
  );
}