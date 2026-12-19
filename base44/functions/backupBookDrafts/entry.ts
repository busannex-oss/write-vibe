import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { backupPlan, loadBackupPolicy, observeBackup } from '../../shared/workflowMasterBackup.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    let user = null;
    try { user = await base44.auth.me(); } catch (_) { user = null; }
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const entities = base44.asServiceRole.entities;
    const plan = backupPlan(await loadBackupPolicy(entities));
    const body = await req.json().catch(() => null);
    if (body?.dry_run === true) return Response.json({ dry_run: true, plan });
    const observationId = crypto.randomUUID();
    if (plan.paused) {
      await observeBackup(entities, plan, observationId, 'skipped');
      return Response.json({ skipped: true, reason: 'Paused in Workflow Master', revision: plan.revision });
    }
    await observeBackup(entities, plan, observationId, 'started');
    const books = await entities.Book.list('-updated_date', 1000);
    const now = new Date().toISOString();
    const file = new File(
      [JSON.stringify({ backed_up_at: now, books }, null, 2)],
      `book-drafts-backup-${now.slice(0, 10)}.json`,
      { type: 'application/json' }
    );
    const { file_uri } = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file });
    const backup = await entities.BookBackup.create({ file_uri, book_count: books.length, backed_up_at: now });
    await observeBackup(entities, plan, observationId, 'snapshot_recorded', backup);

    return Response.json({ book_count: books.length, file_uri });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}