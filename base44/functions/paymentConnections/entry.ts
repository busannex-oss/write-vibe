import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { stripeRequest } from '../../shared/stripe.ts';

// Connection lifecycle for the app's payment account.
// Verifying and approving are owner actions and are recorded in the audit trail.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const svc = base44.asServiceRole;
    const now = new Date().toISOString();

    const existing = (await svc.entities.PaymentProvider.filter({ name: 'Stripe' }, '-created_date', 1))[0] || null;

    if (action === 'verify') {
      const key = secrets.get('STRIPE_SECRET_KEY');
      if (!key) return Response.json({ error: 'Stripe is not configured for this app' }, { status: 409 });

      const account = await stripeRequest(key, 'GET', '/account');
      const mode = String(key).startsWith('sk_live_') ? 'live' : 'test';
      const patch = {
        name: 'Stripe',
        type: 'direct_processor',
        status: mode === 'live' ? 'live' : 'test_connected',
        eligibility: 'eligible',
        jurisdiction: account?.country || existing?.jurisdiction || '',
        external_account_id: account?.id || '',
        mode,
        verified_at: now,
        verified_on: now.slice(0, 10),
        verification_status: 'owner_verified',
        source_url: 'https://stripe.com/pricing',
        notes: 'Connected through the app\'s Stripe integration.'
      };

      const record = existing
        ? await svc.entities.PaymentProvider.update(existing.id, patch)
        : await svc.entities.PaymentProvider.create(patch);

      await svc.entities.PaymentAuditEvent.create({
        action: 'connection_verified',
        provider_id: record.id,
        detail: `Stripe ${mode} account ${account?.id || 'unknown'} confirmed by live API call`,
        actor_email: user.email,
        at: now
      });

      return Response.json({ provider: record });
    }

    if (!existing) return Response.json({ error: 'Verify the connection first' }, { status: 409 });

    if (action === 'approve') {
      if (!existing.external_account_id) return Response.json({ error: 'Verify the connection first' }, { status: 409 });
      const record = await svc.entities.PaymentProvider.update(existing.id, {
        checkout_enabled: true,
        checkout_approved_by: user.email,
        checkout_approved_at: now
      });
      await svc.entities.PaymentAuditEvent.create({
        action: 'checkout_approved',
        provider_id: record.id,
        detail: `${record.name} (${record.mode || 'test'}) approved for checkout by ${user.email}`,
        actor_email: user.email,
        at: now
      });
      return Response.json({ provider: record });
    }

    if (action === 'revoke') {
      const record = await svc.entities.PaymentProvider.update(existing.id, {
        checkout_enabled: false,
        status: 'paused',
        checkout_approved_by: '',
        checkout_approved_at: ''
      });
      await svc.entities.PaymentAuditEvent.create({
        action: 'checkout_paused',
        provider_id: record.id,
        detail: `Checkout paused by ${user.email}`,
        actor_email: user.email,
        at: now
      });
      return Response.json({ provider: record });
    }

    return Response.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error) {
    console.error('paymentConnections failed:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}