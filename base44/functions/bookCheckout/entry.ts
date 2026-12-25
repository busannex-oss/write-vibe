import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { stripeRequest, moneyToMinor } from '../../shared/stripe.ts';

// Guest checkout for a single book edition.
// The buyer picks a book and edition only; price and currency come from the
// book record the buyer cannot write, and the attempt is pinned to the
// approved connection before the redirect.

// The redirect base must never come from the caller. This app is public, so a
// direct request to this endpoint can carry any X-Base44-App-Url value; only
// this app's own origins are accepted, everything else falls back to the
// canonical public origin. This keeps Stripe's post-payment redirect on our
// own domain instead of an attacker-chosen site.
const CANONICAL_ORIGIN = 'https://thewritevibe.net';
const ALLOWED_HOSTS = new Set(['thewritevibe.net', 'www.thewritevibe.net', 'writevibe.base44.app']);

function resolveOrigin(raw: string | null): string {
  if (!raw) return CANONICAL_ORIGIN;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return CANONICAL_ORIGIN;
    if (ALLOWED_HOSTS.has(url.hostname)) return url.origin;
    // Platform-hosted preview/published hosts are platform-owned, not caller-owned.
    if (url.hostname.endsWith('.base44.app')) return url.origin;
    return CANONICAL_ORIGIN;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const { book_id, edition_id, quantity } = body;
    if (!book_id) return Response.json({ error: 'book_id is required' }, { status: 400 });

    const origin = resolveOrigin(req.headers.get('x-base44-app-url'));

    const qty = Math.min(10, Math.max(1, Math.floor(Number(quantity) || 1)));
    const svc = base44.asServiceRole;

    const book = await svc.entities.Book.get(book_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!book) return Response.json({ error: 'Book not found' }, { status: 404 });

    const editions = (Array.isArray(book.editions) ? book.editions : []).filter((e) => moneyToMinor(e?.price));
    const edition = edition_id ? editions.find((e) => e.edition_id === edition_id) : editions[0];
    if (!edition) return Response.json({ error: 'This book has no purchasable edition yet' }, { status: 409 });

    const unit = moneyToMinor(edition.price);
    const currency = String(edition.currency || 'USD').toUpperCase();
    const amount = unit * qty;

    const routes = await svc.entities.PaymentRoute.filter({ book_id, status: 'active' }, '-created_date', 1);
    const route = routes[0] || null;
    const provider = route
      ? await svc.entities.PaymentProvider.get(route.provider_id).catch(() => null)
      : (await svc.entities.PaymentProvider.filter({ checkout_enabled: true }, '-created_date', 1))[0] || null;

    if (!provider || !provider.checkout_enabled) {
      return Response.json({ error: 'No payment connection is approved for checkout' }, { status: 409 });
    }

    const buyer = await base44.auth.me().catch(() => null);

    const sale = await svc.entities.BookSale.create({
      book_id,
      book_title: book.title,
      owner_id: book.created_by_id,
      edition_id: edition.edition_id || '',
      edition_format: edition.format || '',
      quantity: qty,
      amount_minor: amount,
      refunded_minor: 0,
      currency,
      status: 'created',
      provider_id: provider.id,
      provider_name: provider.name,
      connection_mode: provider.mode || 'test',
      buyer_email: buyer?.email || '',
      buyer_user_id: buyer?.id || '',
      description: `${book.title} — ${edition.format || 'edition'}`
    });

    const successUrl = `${origin}/BookWebsite?id=${encodeURIComponent(book_id)}&checkout=success`;
    const cancelUrl = `${origin}/BookWebsite?id=${encodeURIComponent(book_id)}&checkout=cancelled`;
    const appId = Deno.env.get('BASE44_APP_ID') || '';

    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('success_url', successUrl);
    params.set('cancel_url', cancelUrl);
    params.set('line_items[0][quantity]', String(qty));
    params.set('line_items[0][price_data][currency]', currency.toLowerCase());
    params.set('line_items[0][price_data][unit_amount]', String(unit));
    params.set('line_items[0][price_data][product_data][name]', `${book.title} — ${edition.format || 'Edition'}`);
    params.set('metadata[base44_app_id]', appId);
    params.set('metadata[book_sale_id]', sale.id);
    params.set('metadata[book_id]', book_id);
    params.set('payment_intent_data[metadata][base44_app_id]', appId);
    params.set('payment_intent_data[metadata][book_sale_id]', sale.id);

    const key = secrets.get('STRIPE_SECRET_KEY');
    if (!key) return Response.json({ error: 'Stripe is not configured for this app' }, { status: 409 });

    try {
      const session = await stripeRequest(key, 'POST', '/checkout/sessions', params, sale.id);
      await svc.entities.BookSale.update(sale.id, { provider_ref: session.id, status: 'pending' });
      return Response.json({ url: session.url, sale_id: sale.id });
    } catch (e) {
      await svc.entities.BookSale.update(sale.id, { status: 'failed', notes: String(e?.message || e) });
      console.error('bookCheckout session failed:', e);
      return Response.json({ error: 'Could not start checkout' }, { status: 502 });
    }
  } catch (error) {
    console.error('bookCheckout failed:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}