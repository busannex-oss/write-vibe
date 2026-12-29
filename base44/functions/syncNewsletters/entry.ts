import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Called only by workflows. Safe to run repeatedly: it writes only when a value differs.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { newsletter_id, subscriber_id } = await req.json();
    const db = base44.asServiceRole.entities;

    if (subscriber_id) {
      const [sub] = await db.NewsletterSubscriber.filter({ id: subscriber_id });
      if (!sub) return Response.json({ skipped: true });
      const [book] = sub.book_id === 'blog' ? [] : await db.Book.filter({ id: sub.book_id });
      const list_name = book ? `${book.title} readers` : 'Blog readers';
      if (sub.list_name !== list_name) await db.NewsletterSubscriber.update(sub.id, { list_name });
      return Response.json({ list_name });
    }

    const [draft] = newsletter_id ? await db.NewsletterDraft.filter({ id: newsletter_id }) : [];
    if (!draft) return Response.json({ skipped: true });

    // Only the draft owner's own calendar entries count.
    const plans = await db.SocialPostPlan.filter({ newsletter_id, created_by_id: draft.created_by_id });
    const sent = draft.status === 'sent';
    const status = sent ? 'sent' : plans.length ? 'scheduled' : 'draft';
    const changes: Record<string, string> = {};
    if (draft.status !== status) changes.status = status;
    if (sent && !draft.sent_at) changes.sent_at = new Date().toISOString();
    if (Object.keys(changes).length) await db.NewsletterDraft.update(draft.id, changes);

    if (sent) {
      for (const plan of plans.filter((p: { sent?: boolean }) => !p.sent)) {
        await db.SocialPostPlan.update(plan.id, { sent: true });
      }
    }
    return Response.json({ status });
  } catch (error) {
    console.error('syncNewsletters failed', error);
    return Response.json({ error: 'Sync failed' }, { status: 500 });
  }
}