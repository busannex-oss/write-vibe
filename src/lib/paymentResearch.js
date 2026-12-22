import { base44 } from "@/api/base44Client";
import { logPaymentEvent } from "@/lib/paymentScoring";

const minor = (v) => (typeof v === "number" ? Math.round(v * 100) : undefined);
const score = (v) => (typeof v === "number" ? Math.min(10, Math.max(0, v)) : undefined);

// Researches processors from the business profile only: no customer records or credentials are sent.
// The model call runs server-side so integration credits cannot be spent from the browser.
export async function researchProviders(profile, existing) {
  const resp = await base44.functions.invoke('researchPaymentProviders', { profile });
  const res = { providers: resp?.data?.providers || [] };
  const today = new Date().toISOString().slice(0, 10);
  const byName = Object.fromEntries(existing.map((p) => [p.name.toLowerCase(), p]));
  const fresh = [];
  for (const r of res.providers || []) {
    const data = {
      name: r.name, type: r.type, eligibility: r.eligibility || "unknown", eligibility_notes: r.eligibility_notes,
      percent_fee_bps: minor(r.percent_fee), fixed_fee_minor: minor(r.fixed_fee), monthly_fee_minor: minor(r.monthly_fee),
      payout_days: typeof r.payout_days === "number" ? r.payout_days : undefined,
      fit_score: score(r.fit_score), integration_score: score(r.integration_score), tools_score: score(r.tools_score), checkout_score: score(r.checkout_score),
      pricing_assumptions: r.pricing_assumptions, source_url: r.source_url, jurisdiction: r.jurisdiction,
      cost_basis: "published", verification_status: "unverified", verified_on: today
    };
    const old = byName[r.name.toLowerCase()];
    // Never overwrite figures the owner verified or a private quote.
    if (!old) fresh.push({ ...data, status: "discovered" });
    else if (old.verification_status !== "owner_verified" && old.cost_basis !== "quoted") await base44.entities.PaymentProvider.update(old.id, data);
  }
  if (fresh.length) await base44.entities.PaymentProvider.bulkCreate(fresh);
  await logPaymentEvent("providers_researched", `${(res.providers || []).length} candidates returned, ${fresh.length} new`);
}