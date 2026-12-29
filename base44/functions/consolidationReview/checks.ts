// Deterministic checks: no AI calls, so the daily run uses no AI credits.

async function all(entity, query) {
  const rows = [];
  let cursor;
  do {
    const page = await entity.filter(query, { sort: '-created_date', limit: 500, cursor });
    rows.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor && rows.length < 5000);
  return rows;
}

const clean = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

// Returns the extra copies in each group; the first row of a group is the one kept.
function extras(rows, keyOf) {
  const seen = new Set();
  return rows.filter((row) => {
    const key = keyOf(row);
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
}

// Each fixable check lists the extra copies and how to set one aside without deleting it.
export const FIXES = {
  duplicate_todos: {
    entity: 'DashboardTask',
    find: async (db) => extras(await all(db.DashboardTask, { completed: false }),
      (t) => `${t.user_email}|${clean(t.title)}`),
    change: () => ({ completed: true }),
  },
  duplicate_sops: {
    entity: 'SOP',
    find: async (db) => {
      const rows = await all(db.SOP, { status: { $ne: 'archived' } });
      // Keep the active, highest-version copy.
      rows.sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || (b.version || 1) - (a.version || 1));
      return extras(rows, (s) => clean(s.title));
    },
    change: () => ({ status: 'archived' }),
  },
  duplicate_agent_tasks: {
    entity: 'AgentTask',
    find: async (db) => extras(await all(db.AgentTask, { status: { $in: ['queued', 'awaiting_approval'] } }),
      (t) => [t.status, t.agent_key, t.book_id, t.owner_email, clean(t.title), clean(t.instructions), clean(t.output)].join('|')),
    change: (t, by) => ({
      status: 'skipped',
      history: [...(t.history || []), { at: new Date().toISOString(), event: 'Skipped as a duplicate', by }],
    }),
  },
};

const FIXABLE = [
  { key: 'duplicate_todos', area: 'Clutter', title: 'Repeated items in task lists', link: '/Dashboard', fix: 'Complete the extra copies' },
  { key: 'duplicate_sops', area: 'Organization', title: 'SOPs sharing the same title', link: '/SOPs', fix: 'Archive the extra copies' },
  { key: 'duplicate_agent_tasks', area: 'Clutter', title: 'Identical agent tasks waiting', link: '/AgentTasks', fix: 'Skip the extra copies' },
];

export async function evaluate(db) {
  const findings = [];
  for (const item of FIXABLE) {
    const rows = await FIXES[item.key].find(db);
    if (!rows.length) continue;
    findings.push({
      ...item,
      count: rows.length,
      detail: item.key === 'duplicate_todos'
        ? 'Matched by title, even if the wording differs. The newest is kept and older ones are marked done, not deleted.'
        : 'One copy of each is kept. Nothing is deleted.',
      examples: [...new Set(rows.map((r) => r.title))].slice(0, 3),
    });
  }

  const review = (key, area, title, link, detail, rows, label) => {
    if (!rows.length) return;
    findings.push({ key, area, title, link, detail, count: rows.length, examples: [...new Set(rows.map(label))].slice(0, 3) });
  };
  const twoWeeksAgo = new Date(Date.now() - 14 * 86400000).toISOString();
  const today = new Date().toISOString().slice(0, 10);

  review('stale_approvals', 'Operations', 'Approvals waiting over two weeks', '/AgentTasks', 'Approve, reject or stop these tasks.',
    await all(db.AgentTask, { status: 'awaiting_approval', created_date: { $lt: twoWeeksAgo } }), (t) => t.title);
  review('failed_tasks', 'Operations', 'Failed agent tasks', '/AgentTasks', 'Retry or clear these tasks.',
    await all(db.AgentTask, { status: 'failed' }), (t) => t.title);
  review('open_errors', 'Health', 'Unresolved errors', '/ErrorDashboard', 'Resolve or close logged errors.',
    await all(db.ErrorLog, { resolved: { $ne: true } }), (e) => String(e.message).slice(0, 90));
  review('overdue_sops', 'Organization', 'SOPs past their review date', '/SOPs', 'Review, update or archive them.',
    await all(db.SOP, { status: 'active', review_date: { $lt: today } }), (s) => s.title);
  const contacts = await all(db.CRMContact, {});
  review('duplicate_contacts', 'Organization', 'Contacts with the same email', '/CRM', 'Merge these by hand so no history is lost.',
    extras(contacts, (c) => clean(c.email)), (c) => c.email);

  return findings;
}