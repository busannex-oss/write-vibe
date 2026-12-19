import { base44 } from "@/api/base44Client";

export const DEFAULT_WEIGHTS = { cost: 25, fit: 25, integration: 15, payout: 10, tools: 15, checkout: 10 };
export const WEIGHT_LABELS = {
  cost: "Total cost", fit: "Offer & market fit", integration: "Integration effort",
  payout: "Payout timing", tools: "Billing & operating tools", checkout: "Checkout experience"
};

// Money and percentages are handled as integers (minor units / basis points), never floats.
export const toMinor = (s) => {
  const m = String(s ?? "").trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
};
export const fromMinor = (n) => (n == null ? "" : `${Math.floor(n / 100)}.${String(n % 100).padStart(2, "0")}`);

export const isExcluded = (p, profile) =>
  !!p.excluded || String(profile?.excluded_providers || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean).includes(p.name.toLowerCase());

export function monthlyCost(p, volume, ticket) {
  if (p.percent_fee_bps == null || p.fixed_fee_minor == null || !volume || !ticket) return null;
  return volume * (Math.round((ticket * p.percent_fee_bps) / 10000) + p.fixed_fee_minor) + (p.monthly_fee_minor || 0);
}

export function scoreProviders(providers, profile) {
  const weights = { ...DEFAULT_WEIGHTS, ...(profile?.score_weights || {}) };
  const ticket = profile?.avg_ticket_minor;
  const rows = providers.map((p) => ({
    provider: p,
    excluded: isExcluded(p, profile),
    costs: ["volume_low", "volume_expected", "volume_high"].map((k) => monthlyCost(p, profile?.[k], ticket))
  }));
  const ranked = rows.filter((r) => !r.excluded && r.provider.eligibility !== "ineligible");
  const known = ranked.map((r) => r.costs[1]).filter((c) => c != null);
  const minCost = known.length ? Math.min(...known) : null;
  rows.forEach((r) => {
    const p = r.provider;
    const cost = r.costs[1];
    r.inputs = {
      cost: cost == null ? null : cost === 0 ? 10 : (10 * minCost) / cost,
      fit: p.fit_score ?? null,
      integration: p.integration_score ?? null,
      payout: p.payout_days == null ? null : Math.max(0, 10 - p.payout_days),
      tools: p.tools_score ?? null,
      checkout: p.checkout_score ?? null
    };
    const keys = Object.keys(weights).filter((k) => r.inputs[k] != null && weights[k] > 0);
    const total = keys.reduce((s, k) => s + weights[k], 0);
    r.score = total ? Math.round((keys.reduce((s, k) => s + weights[k] * r.inputs[k], 0) / total) * 10) : null;
    r.provisional = Object.values(r.inputs).some((v) => v == null) || p.eligibility !== "eligible" || p.verification_status !== "owner_verified";
    r.rankable = ranked.includes(r);
  });
  return rows.sort((a, b) => Number(b.rankable) - Number(a.rankable) || (b.score ?? -1) - (a.score ?? -1));
}

export async function logPaymentEvent(action, detail, provider_id) {
  const user = await base44.auth.me();
  await base44.entities.PaymentAuditEvent.create({ action, detail, provider_id, actor_email: user.email, at: new Date().toISOString() });
}