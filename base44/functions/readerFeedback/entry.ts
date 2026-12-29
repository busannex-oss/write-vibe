import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// One inbox for reader feedback on the caller's books and blog posts (admins see all).
const SOURCES = {
  note: { entity: 'BookComment', parent: 'book_id' },
  review: { entity: 'Review', parent: 'book_id' },
  blog: { entity: 'BlogComment', parent: 'post_id' },
};

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: 'Please sign in' }, { status: 401 });

  const db = base44.asServiceRole.entities;
  const isAdmin = user.role === 'admin';
  const body = await req.json().catch(() => ({}));
  const owns = (record) => !!record && (isAdmin || record.created_by_id === user.id);

  if (body.action === 'update') {
    const source = SOURCES[body.source];
    if (!source) return Response.json({ error: 'Unknown feedback type' }, { status: 400 });
    const [item] = await db[source.entity].filter({ id: String(body.id) });
    if (!item) return Response.json({ error: 'Feedback not found' }, { status: 404 });
    const parentEntity = source.parent === 'book_id' ? db.Book : db.BlogPost;
    const [parent] = await parentEntity.filter({ id: item[source.parent] });
    if (!owns(parent)) return Response.json({ error: 'Not allowed' }, { status: 403 });

    const changes: Record<string, unknown> = {};
    let addressed = typeof body.addressed === 'boolean' ? body.addressed : undefined;
    if (typeof body.reply === 'string') {
      changes.author_reply = body.reply.trim().slice(0, 2000);
      changes.author_reply_name = user.full_name || 'Author';
      if (changes.author_reply) addressed = true;
    }
    if (addressed !== undefined) {
      if (body.source === 'note') changes.status = addressed ? 'addressed' : 'open';
      else changes.addressed = addressed;
    }
    await db[source.entity].update(item.id, changes);
    return Response.json({ ok: true });
  }

  const limit = Math.min(Math.max(Number(body.limit) || 10, 1), 500);
  const done = body.view === 'addressed';
  const mine = isAdmin ? {} : { created_by_id: user.id };
  const [books, posts] = await Promise.all([
    db.Book.filter(mine, '-created_date', 500),
    db.BlogPost.filter(mine, '-created_date', 500),
  ]);
  const titles = new Map([...books, ...posts].map((r) => [r.id, r]));
  const bookIds = books.map((b) => b.id);
  const postIds = posts.map((p) => p.id);

  // Your own comments aren't reader feedback, so they're left out.
  const queries = (isDone: boolean) => ({
    note: {
      book_id: { $in: bookIds },
      author_email: { $ne: user.email },
      status: isDone ? { $in: ['addressed', 'dismissed'] } : 'open',
    },
    review: { book_id: { $in: bookIds }, status: { $ne: 'rejected' }, addressed: isDone ? true : { $ne: true } },
    blog: {
      post_id: { $in: postIds },
      created_by_id: { $ne: user.id },
      status: 'visible',
      addressed: isDone ? true : { $ne: true },
    },
  });

  const keys = Object.keys(SOURCES);
  const countAll = async (isDone: boolean) => {
    const counts = await Promise.all(keys.map((k) => db[SOURCES[k].entity].count(queries(isDone)[k])));
    return counts.reduce((sum, n) => sum + n, 0);
  };

  const [open, addressed, lists] = await Promise.all([
    countAll(false),
    countAll(true),
    Promise.all(keys.map((k) => db[SOURCES[k].entity].filter(queries(done)[k], '-created_date', limit))),
  ]);

  const items = lists.flatMap((records, i) => records.map((r) => {
    const source = keys[i];
    const parent = titles.get(r[SOURCES[source].parent]);
    return {
      id: r.id,
      source,
      parent_id: parent?.id,
      parent_title: parent?.title || 'Untitled',
      parent_slug: parent?.slug,
      name: r.author_name && !r.author_name.includes('@') ? r.author_name : 'Reader',
      text: r.content,
      rating: r.rating,
      chapter_number: r.chapter_number,
      pending: source === 'review' && r.status === 'pending',
      reply: r.author_reply || '',
      // Stored times are UTC but can arrive without a zone marker
      date: /(Z|[+-]\d\d:\d\d)$/.test(r.created_date) ? r.created_date : `${r.created_date}Z`,
    };
  })).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, limit);

  return Response.json({ items, open, addressed });
}