import { format, parseISO, isValid } from "date-fns";

const safeDate = (value) => {
  if (!value) return null;
  const d = typeof value === "string" ? parseISO(value) : new Date(value);
  return isValid(d) ? d : null;
};

export const dayKey = (date) => format(date, "yyyy-MM-dd");

export const EVENT_STYLES = {
  release:    { label: "Book Launch",   dot: "bg-emerald-400", chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  kdp:        { label: "Amazon KDP",     dot: "bg-sky-400",     chip: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  acx:        { label: "Audiobook ACX",  dot: "bg-violet-400",  chip: "bg-violet-500/15 text-violet-300 border-violet-500/30" },
  social:     { label: "Social Activity", dot: "bg-orange-400", chip: "bg-orange-500/15 text-orange-300 border-orange-500/30" },
  plan:       { label: "Planned Social Post", dot: "bg-amber-400", chip: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  newsletter: { label: "Planned Newsletter", dot: "bg-teal-400", chip: "bg-teal-500/15 text-teal-300 border-teal-500/30" },
  scheduled:  { label: "Scheduled Blog Post", dot: "bg-rose-400", chip: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
};

/** Build a flat list of calendar events from book and promotion schedules. */
export function buildTimelineEvents(books = [], posts = [], plans = [], scheduledPosts = []) {
  const events = [];

  books.forEach((book) => {
    const release = safeDate(book.website_config?.release_date);
    if (release) {
      events.push({ id: `${book.id}-release`, date: release, type: "release", title: `${book.title} launches`, bookId: book.id });
    }
    const kdp = safeDate(book.amazon_kdp_submitted_at);
    if (kdp) {
      events.push({ id: `${book.id}-kdp`, date: kdp, type: "kdp", title: `${book.title} — KDP submitted`, meta: book.amazon_kdp_status });
    }
    const acx = safeDate(book.amazon_acx_submitted_at);
    if (acx) {
      events.push({ id: `${book.id}-acx`, date: acx, type: "acx", title: `${book.title} — ACX submitted`, meta: book.amazon_acx_status });
    }
  });

  posts.forEach((post) => {
    const date = safeDate(post.posted_at);
    if (!date) return;
    events.push({
      id: `post-${post.id}`,
      date,
      type: "social",
      title: post.caption || "Social post",
      meta: [post.status === 'posted' ? 'Published' : post.status, ...(post.platforms || []), format(date, 'p')].filter(Boolean).join(' · '),
    });
  });

  plans.forEach(plan => {
    const date = safeDate(plan.planned_date);
    if (date) events.push({ id: `plan-${plan.id}`, date, type: plan.channel === 'Newsletter' ? 'newsletter' : 'plan', title: plan.caption, meta: plan.sent ? `${plan.channel} · Sent` : plan.channel, plan });
  });

  scheduledPosts.forEach(post => {
    const date = safeDate(post.scheduled_for);
    if (post.status !== 'scheduled' || !date) return;
    events.push({ id: `scheduled-${post.id}`, date, type: 'scheduled', title: post.title, meta: format(date, 'p') });
  });

  return events.sort((a, b) => a.date - b.date);
}

/** Group events by yyyy-MM-dd for fast day lookups. */
export function groupByDay(events) {
  return events.reduce((acc, event) => {
    const key = dayKey(event.date);
    (acc[key] = acc[key] || []).push(event);
    return acc;
  }, {});
}