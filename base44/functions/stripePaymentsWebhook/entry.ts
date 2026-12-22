import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { verifyStripeSignature, stripeRequest } from '../../shared/stripe.ts';

// Stripe webhook: the only place a book sale becomes paid.
// Signature verified first, every transition idempotent, and the paid status
// is only accepted when the amount and currency match the stored attempt.
export default async function (req) {
  const raw = await req.text();
  try {
    const secret = secrets.get('STRIPE_WEBHOOK_SECRET');
    if (!secret) return Response.json({ error: 'Webhook not configured' }, { status: 500 });

    const valid = await verifyStripeSignature(raw, req.headers.get('stripe-signature') || '', secret);
    if (!valid) return Response.json({ error: 'Invalid signature' }, { status: 400 });

    const event = JSON.parse(raw);
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const now = new Date().toISOString();
    const type = event?.type;
    const obj = event?.data?.object || {};

    // Base44 merchant self-test charges are not customer orders.
    if (obj?.metadata?.base44_test_checkout === 'true') {
      return Response.json({ received: true, skipped: 'self-test' });
    }

    const markPaid = async (session) => {
      const saleId = session?.metadata?.book_sale_id;
      if (!saleId) return { skipped: 'no sale' };

      const sale = await svc.entities.BookSale.get(saleId).catch(() => null);
      if (!sale) return { skipped: 'unknown sale' };
      if (sale.status === 'paid' || sale.status === 'refunded') return { skipped: 'already settled' };

      const amountMatches = Number(session.amount_total) === Number(sale.amount_minor);
      const currencyMatches = String(session.currency || '').toUpperCase() === String(sale.currency || '').toUpperCase();
      if (!amountMatches || !currencyMatches) {
        await svc.entities.BookSale.update(sale.id, {
          notes: `Payment not accepted: provider reported ${session.amount_total} ${session.currency}, expected ${sale.amount_minor} ${sale.currency}`
        });
        return { skipped: 'amount or currency mismatch' };
      }

      let chargeId = '';
      if (session.payment_intent) {
        try {
          const key = secrets.get('STRIPE_SECRET_KEY');
          const intent = await stripeRequest(key, 'GET', `/payment_intents/${session.payment_intent}`);
          chargeId = intent?.latest_charge || '';
        } catch (e) {
          console.error('book sale charge lookup failed:', e);
        }
      }

      await svc.entities.BookSale.update(sale.id, {
        status: 'paid',
        paid_at: now,
        last_event_id: event.id,
        provider_payment_ref: session.payment_intent || '',
        provider_charge_id: chargeId,
        buyer_email: session.customer_details?.email || sale.buyer_email || ''
      });

      await svc.entities.PaymentAuditEvent.create({
        action: 'book_sale_paid',
        provider_id: sale.provider_id,
        detail: `${sale.book_title} · ${(Number(sale.amount_minor) / 100).toFixed(2)} ${sale.currency} verified by provider`,
        actor_email: 'stripe-webhook',
        at: now
      });

      return { paid: sale.id };
    };

    if (type === 'checkout.session.completed') {
      if (obj.payment_status !== 'paid') return Response.json({ received: true, pending: true });
      return Response.json({ received: true, ...(await markPaid(obj)) });
    }

    if (type === 'checkout.session.async_payment_succeeded') {
      return Response.json({ received: true, ...(await markPaid(obj)) });
    }

    if (type === 'checkout.session.async_payment_failed') {
      const saleId = obj?.metadata?.book_sale_id;
      if (saleId) {
        const sale = await svc.entities.BookSale.get(saleId).catch(() => null);
        if (sale && sale.status !== 'paid') {
          await svc.entities.BookSale.update(sale.id, { status: 'failed', last_event_id: event.id });
        }
      }
      return Response.json({ received: true, failed: true });
    }

    if (type === 'charge.refunded') {
      const found = await svc.entities.BookSale.filter({ provider_charge_id: obj.id }, '-created_date', 1);
      const sale = found[0] || null;
      if (!sale) return Response.json({ received: true, skipped: 'unknown charge' });

      const refunded = Number(obj.amount_refunded) || 0;
      await svc.entities.BookSale.update(sale.id, {
        refunded_minor: refunded,
        status: refunded >= Number(sale.amount_minor) ? 'refunded' : 'paid',
        last_event_id: event.id
      });
      return Response.json({ received: true, refunded: sale.id });
    }

    if (type === 'charge.dispute.created') {
      const found = await svc.entities.BookSale.filter({ provider_charge_id: obj.charge }, '-created_date', 1);
      const sale = found[0] || null;
      if (sale) await svc.entities.BookSale.update(sale.id, { status: 'disputed', last_event_id: event.id });
      return Response.json({ received: true, disputed: sale?.id || null });
    }

    return Response.json({ received: true, ignored: type });
  } catch (error) {
    console.error('stripePaymentsWebhook failed:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}