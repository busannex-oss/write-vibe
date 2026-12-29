// Copies one person's upcoming launch dates and post schedules into their
// Google Calendar. Safe to run repeatedly: each record maps to a fixed event id,
// so reruns update the same event, and dates removed in the app are removed too.

const EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const TAG = 'writevibe';
const PAGE = 500;

const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
const allDay = (date: string) => ({ start: { date }, end: { date: nextDay(date) } });

// Event ids may only use 0-9 and a-v; record ids are hexadecimal.
const eventId = (kind: 'a' | 'b' | 'c', recordId: string) => `vibe${kind}${recordId}`;

export async function collectEvents(svc: any, user: { id: string; email: string; role: string }) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  const now = new Date().toISOString();
  const [books, plans, posts] = await Promise.all([
    svc.entities.Book.filter({ created_by: user.email, 'website_config.release_date': { $gte: today } }, { limit: PAGE }),
    svc.entities.SocialPostPlan.filter({ created_by_id: user.id, planned_date: { $gte: today } }, { limit: PAGE }),
    // The blog is run by admins, so only their calendars get its schedule.
    user.role === 'admin'
      ? svc.entities.BlogPost.filter({ status: 'scheduled', scheduled_for: { $gte: now } }, { limit: PAGE })
      : { items: [], has_more: false },
  ]);

  const events = [
    ...books.items.map((b: any) => ({
      id: eventId('a', b.id),
      summary: `Book launch: ${b.title}`,
      ...allDay(b.website_config.release_date.slice(0, 10)),
    })),
    ...plans.items.map((p: any) => ({
      id: eventId('b', p.id),
      summary: `Post on ${p.channel}`,
      description: p.caption,
      ...allDay(p.planned_date.slice(0, 10)),
    })),
    ...posts.items.map((p: any) => ({
      id: eventId('c', p.id),
      summary: `Blog post goes live: ${p.title}`,
      start: { dateTime: new Date(p.scheduled_for).toISOString() },
      end: { dateTime: new Date(Date.parse(p.scheduled_for) + 30 * 60000).toISOString() },
    })),
  ];
  return { events, complete: !books.has_more && !plans.has_more && !posts.has_more };
}

export async function pushEvents(accessToken: string, events: any[], complete: boolean) {
  const call = (url: string, method = 'GET', body?: unknown) => fetch(url, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const fail = async (res: Response) => { throw new Error(`Google Calendar ${res.status}: ${await res.text()}`); };

  for (const event of events) {
    const body = { ...event, status: 'confirmed', extendedProperties: { private: { [TAG]: '1' } } };
    let res = await call(`${EVENTS_URL}/${event.id}`, 'PUT', body);
    if (res.status === 404) res = await call(EVENTS_URL, 'POST', body);
    if (!res.ok) await fail(res);
  }

  // Only clean up when every record was read, so nothing valid gets removed.
  let removed = 0;
  if (complete) {
    const keep = new Set(events.map((e) => e.id));
    const stale: string[] = [];
    let pageToken = '';
    do {
      const query = new URLSearchParams({ privateExtendedProperty: `${TAG}=1`, timeMin: new Date().toISOString(), maxResults: '250' });
      if (pageToken) query.set('pageToken', pageToken);
      const res = await call(`${EVENTS_URL}?${query}`);
      if (!res.ok) await fail(res);
      const data = await res.json();
      stale.push(...(data.items || []).filter((e: any) => !keep.has(e.id)).map((e: any) => e.id));
      pageToken = data.nextPageToken || '';
    } while (pageToken);

    for (const id of stale) {
      const res = await call(`${EVENTS_URL}/${id}`, 'DELETE');
      if (!res.ok && res.status !== 410) await fail(res);
      removed += 1;
    }
  }
  return { synced: events.length, removed };
}