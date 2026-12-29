import { createClientFromRequest } from 'npm:@base44/sdk@0.8.73';
import { evaluate, FIXES } from './checks.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { action = 'run', key } = await req.json().catch(() => ({}));
    if (!['run', 'fix', 'dismiss', 'restore'].includes(action)) return Response.json({ error: 'Unknown action' }, { status: 400 });
    if (action === 'fix' && !Object.hasOwn(FIXES, key)) return Response.json({ error: 'This finding cannot be fixed automatically' }, { status: 400 });

    const db = base44.asServiceRole.entities;
    const [saved] = await db.ConsolidationReview.list('-created_date', 1);
    let dismissed = saved?.dismissed_keys || [];
    const history = saved?.history || [];

    if (action === 'dismiss' && key) dismissed = [...new Set([...dismissed, key])];
    if (action === 'restore') dismissed = [];

    if (action === 'fix') {
      const fix = FIXES[key];
      // Recomputed here so only records that are still duplicates get changed.
      const rows = (await fix.find(db)).slice(0, 100);
      for (const row of rows) await db[fix.entity].update(row.id, fix.change(row, user.email));
      history.unshift({ at: new Date().toISOString(), by: user.email, key, count: rows.length, ids: rows.map((r) => r.id) });
    }

    const record = {
      ran_at: new Date().toISOString(),
      findings: await evaluate(db),
      dismissed_keys: dismissed,
      history: history.slice(0, 50),
    };
    if (saved) await db.ConsolidationReview.update(saved.id, record);
    else await db.ConsolidationReview.create(record);

    return Response.json({ findings: record.findings.length });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}