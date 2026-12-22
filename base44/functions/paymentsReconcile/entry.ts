import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { stripeRequest } from '../../shared/stripe.ts';

const MAPPED_TYPES = new Set(['charge', 'refund', 'payment_refund', 'adjustment', 'payout']);

// Two independent balance proofs at the same cutoff: statement activity from
// the provider and the adjusted ledger from recorded sales. Nothing here posts
// to the ledger; a period is only marked reconciled after controls pass and an
// authorized reviewer finalizes it.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'preview';
    const svc = base44.asServiceRole;
    const now = new Date().toISOString();

    if (action === 'finalize') {
      if (!body.id) return Response.json({ error: 'id is required' }, { status: 400 });
      const period = await svc.entities.ReconciliationPeriod.get(body.id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!period) return Response.json({ error: 'Not found' }, { status: 404 });
      if (period.status === 'reconciled') return Response.json({ period });
      if (!period.controls_passed) {
        return Response.json({ error: 'Controls have not passed for this period' }, { status: 409 });
      }
      const updated = await svc.entities.ReconciliationPeriod.update(period.id, {
        status: 'reconciled',
        reviewed_by: user.email,
        finalized_at: now
      });
      return Response.json({ period: updated });
    }

    const { period_start, period_end } = body;
    if (!period_start || !period_end) {
      return Response.json({ error: 'period_start and period_end are required' }, { status: 400 });
    }
    const start = new Date(`${period_start}T00:00:00Z`);
    const end = new Date(`${period_end}T23:59:59Z`);
    if (!(start < end)) return Response.json({ error: 'period_start must be before period_end' }, { status: 400 });

    const key = secrets.get('STRIPE_SECRET_KEY');
    if (!key) return Response.json({ error: 'Stripe is not configured for this app' }, { status: 409 });

    const connection = (await svc.entities.PaymentProvider.filter({ checkout_enabled: true }, '-created_date', 1))[0]
      || (await svc.entities.PaymentProvider.filter({ name: 'Stripe' }, '-created_date', 1))[0]
      || null;

    // ── Statement-activity proof ────────────────────────────────────────────
    const entries = [];
    let startingAfter = '';
    for (let page = 0; page < 20; page++) {
      const qs = new URLSearchParams({
        limit: '100',
        'created[gte]': String(Math.floor(start.getTime() / 1000)),
        'created[lte]': String(Math.floor(end.getTime() / 1000))
      });
      if (startingAfter) qs.set('starting_after', startingAfter);
      const res = await stripeRequest(key, 'GET', `/balance_transactions?${qs.toString()}`);
      const data = res?.data || [];
      entries.push(...data);
      if (!res?.has_more || !data.length) break;
      startingAfter = data[data.length - 1].id;
    }

    let statementMinor = 0;
    const unmapped = new Set();
    for (const e of entries) {
      if (e.type === 'charge' || e.type === 'refund' || e.type === 'payment_refund') {
        statementMinor += Number(e.amount || 0) + Number(e.fee || 0);
      } else if (!MAPPED_TYPES.has(e.type)) {
        unmapped.add(e.type);
      }
    }

    // ── Adjusted-ledger proof ───────────────────────────────────────────────
    const settled = await svc.entities.BookSale.filter(
      { status: { $in: ['paid', 'refunded', 'disputed'] } },
      '-paid_at',
      500
    );
    const inPeriod = settled.filter((s) => s.paid_at && s.paid_at >= start.toISOString() && s.paid_at <= end.toISOString());
    const ledgerMinor = inPeriod.reduce(
      (sum, s) => sum + Number(s.amount_minor || 0) - Number(s.refunded_minor || 0),
      0
    );

    // ── Exception matching ──────────────────────────────────────────────────
    const statementCharges = new Map();
    for (const e of entries) if (e.source) statementCharges.set(e.source, e);

    const exceptions = [];
    for (const s of inPeriod) {
      const match = s.provider_charge_id ? statementCharges.get(s.provider_charge_id) : null;
      if (!match) {
        exceptions.push({
          type: 'ledger_without_statement',
          ref: s.id,
          book_title: s.book_title,
          amount_minor: Number(s.amount_minor || 0),
          detail: 'Sale has no matching statement entry at this cutoff'
        });
        continue;
      }
      const expected = Number(s.amount_minor || 0) - Number(s.refunded_minor || 0);
      const actual = Number(match.amount || 0) + Number(match.fee || 0);
      if (expected !== actual) {
        exceptions.push({
          type: 'amount_mismatch',
          ref: s.id,
          book_title: s.book_title,
          amount_minor: expected - actual,
          detail: `Ledger ${expected} vs statement ${actual} (minor units)`
        });
      }
    }

    const saleCharges = new Set(inPeriod.map((s) => s.provider_charge_id).filter(Boolean));
    for (const e of entries) {
      if (e.type !== 'charge' || !e.source || saleCharges.has(e.source)) continue;
      exceptions.push({
        type: 'statement_without_ledger',
        ref: e.source,
        amount_minor: Number(e.amount || 0) + Number(e.fee || 0),
        detail: 'Statement charge is not linked to a recorded sale'
      });
    }

    // ── Missing periods ─────────────────────────────────────────────────────
    const missingPeriods = [];
    for (
      let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
      d <= end;
      d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
    ) {
      const mStart = d.toISOString();
      const mEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59)).toISOString();
      const hasSales = inPeriod.some((s) => s.paid_at >= mStart && s.paid_at <= mEnd);
      const hasStatement = entries.some((e) => {
        const at = new Date(Number(e.created || 0) * 1000).toISOString();
        return at >= mStart && at <= mEnd;
      });
      if (hasSales !== hasStatement) missingPeriods.push(mStart.slice(0, 7));
    }

    const difference = statementMinor - ledgerMinor;
    const controlsPassed =
      difference === 0 && exceptions.length === 0 && missingPeriods.length === 0 && unmapped.size === 0;

    const computed = {
      label: `${period_start} → ${period_end}`,
      period_start,
      period_end,
      cutoff: end.toISOString(),
      provider_id: connection?.id || '',
      provider_name: connection?.name || 'Stripe',
      connection_mode: connection?.mode || 'test',
      statement_activity_minor: statementMinor,
      adjusted_ledger_minor: ledgerMinor,
      difference_minor: difference,
      sale_count: inPeriod.length,
      statement_entry_count: entries.length,
      excluded_count: settled.length - inPeriod.length,
      missing_periods: missingPeriods,
      unmapped_accounts: Array.from(unmapped),
      exceptions: exceptions.slice(0, 100),
      controls_passed: controlsPassed,
      status: 'draft',
      prepared_by: user.email,
      prepared_at: now
    };

    if (action === 'save') {
      const saved = await svc.entities.ReconciliationPeriod.create(computed);
      return Response.json({ period: saved, computed });
    }

    return Response.json({ computed });
  } catch (error) {
    console.error('paymentsReconcile failed:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}