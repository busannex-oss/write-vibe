export const backupKey = 'daily_book_drafts_backup';
export const defaultBackupPolicy = { paused: false };

export async function loadBackupPolicy(entities) {
  const { items } = await entities.WorkflowMasterRecord.filter({ kind: 'backup_policy' }, { limit: 2 });
  if (items.length > 1) throw new Error('Ambiguous Workflow Master backup policy');
  return items[0] || null;
}

export function backupPlan(record) {
  if (record && (typeof record.definition?.paused !== 'boolean' || !Number.isSafeInteger(record.revision))) {
    throw new Error('Invalid Workflow Master backup policy');
  }
  const paused = record?.definition.paused ?? defaultBackupPolicy.paused;
  return { paused, revision: record?.revision ?? 0, next: paused ? 'Skip this invocation before reading books' : 'Read up to 1,000 books, store a private snapshot and record it' };
}

export async function observeBackup(entities, plan, observationId, outcome, backup) {
  await entities.WorkflowMasterReceipt.create({ workflow_key: backupKey, revision: plan.revision, observation_id: observationId, outcome,
    ...(backup ? { backup_id: backup.id, book_count: backup.book_count } : {})
  }).catch(() => console.warn('Workflow Master could not record backup evidence', observationId, outcome));
}