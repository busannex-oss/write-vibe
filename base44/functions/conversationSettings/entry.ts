import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { policyValues, revisionView, specVersion, supportDefaults } from '../../shared/conversationPolicy.ts';
import { privateJson } from '../../shared/privateResponse.ts';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return privateJson({ error: 'Sign in first.' }, { status: 401 });
    if (user.role !== 'admin') return privateJson({ error: 'Admin access required.' }, { status: 403 });
    const body = await req.json().catch(() => null);
    if (!body || !['read', 'save', 'restore'].includes(body.action)) return privateJson({ error: 'Invalid settings action.' }, { status: 400 });
    const revisions = base44.asServiceRole.entities.ConversationPolicyRevision;
    const [{ items }, { items: receipts }] = await Promise.all([
      revisions.filter({ spec_version: specVersion }, { sort: '-created_date', limit: 12 }),
      base44.asServiceRole.entities.ConversationReceipt.list({ sort: '-created_date', limit: 12 }),
    ]);
    const rows = items.filter(row => policyValues(row));
    const latest = rows[0];
    const current = () => ({ version: specVersion, defaults: supportDefaults, effective: policyValues(rows[0]) || supportDefaults,
      revisions: rows.slice(0, 12).map(revisionView), operations: receipts.map(r => ({ id: r.request_id, at: r.created_date, state: r.state, ms: r.duration_ms, revision: r.policy_revision })) });
    if (body.action === 'read') return privateJson(current());
    if ((body.expected_revision ?? null) !== (latest?.id ?? null)) {
      return privateJson({ error: 'Settings changed. Reload before saving.' }, { status: 409 });
    }
    let next = policyValues(body.values);
    let restored;
    if (body.action === 'restore') {
      restored = rows.find(row => row.id === body.revision_id);
      if (body.revision_id !== 'defaults' && !restored) return privateJson({ error: 'Revision unavailable.' }, { status: 404 });
      next = restored ? policyValues(restored) : supportDefaults;
    }
    if (!next) return privateJson({ error: 'Invalid policy values.' }, { status: 400 });
    if (body.action === 'save' && JSON.stringify(next) === JSON.stringify(policyValues(latest) || supportDefaults)) return privateJson(current());
    const row = await revisions.create({ ...next, spec_version: specVersion, changed_by_id: user.id,
      ...(body.action === 'restore' ? { restored_from: restored?.id ?? 'defaults' } : {}) });
    rows.unshift(row);
    return privateJson(current());
  } catch {
    return privateJson({ error: 'Could not load or save conversation settings.' }, { status: 500 });
  }
}