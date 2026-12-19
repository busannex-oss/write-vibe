import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { backupKey, backupPlan, loadBackupPolicy } from '../../shared/workflowMasterBackup.ts';
import { inventory, inventoryDate } from '../../shared/workflowMasterInventory.ts';
import { FOUNDER_EMAIL } from '../../shared/founder.ts';

const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const clean = (s, n) => typeof s === 'string' && s.length <= n ? s.trim() : '';
const fetchRecord = (records, id) => records.get(id).catch(e => e.status === 404 ? null : Promise.reject(e));

function draftFrom(body, user, current) {
  const name = clean(body.name, 120), purpose = clean(body.purpose, 800), outcome = clean(body.outcome, 800);
  const submitted = body.steps;
  if (!name || !purpose || !outcome || !Array.isArray(submitted) || submitted.length < 1 || submitted.length > 12) return null;
  const allowed = new Set((current?.definition.steps ?? []).map(step => step.id));
  const claimed = new Set();
  const steps = submitted.map(step => {
    const label = clean(step?.label, 240);
    if (!label || (step.id && (!allowed.has(step.id) || claimed.has(step.id)))) return null;
    if (step.id) claimed.add(step.id);
    return { id: step.id || crypto.randomUUID(), label };
  });
  if (steps.includes(null)) return null;
  return { name, definition: { purpose, outcome, steps, owner: body.assignToMe ? { id: user.id, name: user.full_name || 'Signed-in administrator' } : current?.definition.owner ?? null } };
}

async function commit(records, current, fields, user, reason) {
  const history = current.history ?? [];
  if (history.length >= 100) return reply({ error: 'This record reached its revision limit. Existing history was preserved.' }, 409);
  const marker = crypto.randomUUID(), revision = current.revision + 1;
  const event = { marker, revision, actor_id: user.id, at: new Date().toISOString(), reason, before: { name: current.name, ...current.definition }, after: { name: fields.name ?? current.name, ...fields.definition } };
  await records.updateMany({ id: current.id, revision: current.revision }, { $set: { ...fields, revision, history: [...history, event] } });
  const saved = await fetchRecord(records, current.id);
  return saved?.history?.some(entry => entry.marker === marker) ? reply({ record: saved }) : reply({ error: 'Another administrator changed this record. Refresh and review the latest version.' }, 409);
}

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user || user.role !== 'admin') return reply({ error: 'Administrator access required' }, 403);
    const body = await req.json().catch(() => null);
    if (!body || typeof body.action !== 'string') return reply({ error: 'Choose a Workflow Master action.' }, 400);
    const entities = client.asServiceRole.entities, records = entities.WorkflowMasterRecord;
    if (body.action === 'discover') return reply({ inventory, inventoryDate });
    if (body.action === 'drafts') {
      const cursor = clean(body.cursor, 2048);
      const result = await records.filter({ kind: 'draft' }, { sort: 'name', limit: 30, ...(cursor ? { cursor } : {}) });
      return reply({ items: result.items.map(({ id, name, revision, definition, updated_date }) => ({ id, name, revision, definition: { purpose: definition.purpose, owner: definition.owner }, updated_date })), next_cursor: result.next_cursor });
    }
    if (['draft', 'save_draft', 'validate_draft'].includes(body.action)) {
      const id = clean(body.id, 100);
      const current = id ? await fetchRecord(records, id) : null;
      if ((body.id && (!current || current.kind !== 'draft')) || (body.action === 'draft' && !current)) return reply({ error: 'Draft not found.' }, 404);
      if (body.action === 'draft') return reply({ record: current });
      const fields = draftFrom(body, user, current);
      if (!fields) return reply({ error: 'Enter a name, purpose, completion criteria and 1–12 uniquely identified, titled steps.' }, 400);
      if (body.action === 'validate_draft') return reply({ message: 'Draft structure is valid. No execution adapter is connected; publish and run are unavailable.' });
      if (!current) return reply({ record: await records.create({ kind: 'draft', revision: 1, history: [], ...fields }) });
      if (current.revision !== body.revision) return reply({ error: 'This draft changed. Reopen the latest version before saving.' }, 409);
      const reason = clean(body.reason, 300);
      if (!reason) return reply({ error: 'Enter a change reason.' }, 400);
      return await commit(records, current, fields, user, reason);
    }
    if (!['backup', 'backup_preview', 'publish_backup'].includes(body.action)) return reply({ error: 'Unsupported Workflow Master action.' }, 400);
    // Published policy is Level 1. This endpoint is not granted to any agent tool.
    if (user.email?.toLowerCase() !== FOUNDER_EMAIL) return reply({ error: 'Level 1: backup policy is reserved for the human system owner.' }, 403);
    const policy = await loadBackupPolicy(entities);
    if (body.action === 'backup') {
      const { items } = await entities.WorkflowMasterReceipt.filter({ workflow_key: backupKey }, { limit: 25, sort: '-created_date' });
      return reply({ policy, plan: backupPlan(policy), receipts: items });
    }
    if (typeof body.paused !== 'boolean') return reply({ error: 'Choose running or paused.' }, 400);
    const plan = backupPlan({ revision: (policy?.revision ?? 0) + 1, definition: { paused: body.paused } });
    if (body.action === 'backup_preview') return reply({ plan });
    if (!policy) return reply({ error: 'The backup policy has not been installed.' }, 409);
    if (policy.revision !== body.revision) return reply({ error: 'The policy changed. Reload and review the latest policy.' }, 409);
    if (backupPlan(policy).paused === body.paused) return reply({ error: 'This setting is already configured.' }, 409);
    const reason = clean(body.reason, 300);
    if (!reason) return reply({ error: 'Enter a change reason.' }, 400);
    return await commit(records, policy, { definition: { paused: body.paused } }, user, reason);
  } catch (error) {
    console.error('Workflow Master request failed', error?.status ?? 'internal');
    return reply({ error: 'Workflow Master could not complete this request.' }, 500);
  }
}