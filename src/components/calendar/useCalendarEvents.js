import { useInfiniteQuery } from '@tanstack/react-query';
import { addDays, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { buildTimelineEvents, dayKey, groupByDay } from '@/lib/publishingTimeline';

export const calendarEventsKey = ['publishing-calendar'];

export default function useCalendarEvents(month) {
  const start = startOfWeek(startOfMonth(month));
  const end = startOfWeek(addDays(endOfWeek(endOfMonth(month)), 1));
  const dates = { $gte: dayKey(start), $lt: dayKey(end) };
  const times = { $gte: start.toISOString(), $lt: end.toISOString() };
  const sources = [
    [base44.entities.Book, { $or: [{ 'website_config.release_date': dates }, { amazon_kdp_submitted_at: times }, { amazon_acx_submitted_at: times }] }, 'id'],
    [base44.entities.SocialPost, { posted_at: times }, 'posted_at'],
    [base44.entities.SocialPostPlan, { planned_date: dates }, 'planned_date'],
    [base44.entities.BlogPost, { status: 'scheduled', scheduled_for: times }, 'scheduled_for'],
  ];
  const query = useInfiniteQuery({
    queryKey: [...calendarEventsKey, dayKey(start), dayKey(end)],
    initialPageParam: sources.map(() => undefined),
    queryFn: ({ pageParam }) => Promise.all(sources.map(([entity, filter, sort], i) =>
      pageParam[i] === null ? null : entity.filter(filter, { limit: 100, sort, cursor: pageParam[i] })
    )),
    getNextPageParam: (pages) => {
      const cursors = pages.map(page => page?.has_more ? page.next_cursor : null);
      return cursors.some(Boolean) ? cursors : undefined;
    },
  });
  const rows = index => query.data?.pages.flatMap(page => page[index]?.items ?? []) ?? [];
  return { ...query, eventsByDay: groupByDay(buildTimelineEvents(rows(0), rows(1), rows(2), rows(3))) };
}