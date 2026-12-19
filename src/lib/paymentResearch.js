import { base44 } from "@/api/base44Client";
import { logPaymentEvent } from "@/lib/paymentScoring";

const num = { type: ["number", "null"] };
const SCHEMA = {
  type: "object",
  properties: {
    providers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          type: { type: "string", enum: ["direct_processor", "gateway", "merchant_of_record"] },
          eligibility: { type: "string", enum: ["eligible", "conditional", "ineligible", "unknown"] },
          eligibility_notes: { type: "string" },
          percent_fee: num, fixed_fee: num, monthly_fee: num, payout_days: num,
          fit_score: num, integration_score: num, tools_score: num, checkout_score: num,
          pricing_assumptions: { type: "string" },
          source_url: { type: "string" },
          jurisdiction: { type: "string" }
        },
        required: ["name"]
      }
    }
  }
};

const minor = (v) => (typeof v === "number" ? Math.round(v * 100) : undefined);
const score = (v) => (typeof v === "number" ? Math.min(10, Math.max(0, v)) : undefined);

// Researches processors from the business profile only: no customer records or credentials are sent.
export async function researchProviders(profile, existing) {
  const res = await base44.integrations.Core.InvokeLLM({
    add_context_from_internet: true,
    response_json_schema: SCHEMA,
    prompt: `Research payment processors for this business using only current official provider documentation, pricing pages, acceptable-use terms and supported country/currency lists.
Business profile: ${JSON.stringify({ ...profile, id: undefined, score_weights: undefined, created_by: undefined })}
Return 6-8 candidates across direct processors, gateways that need a merchant account, and merchant-of-record services. Apply the same evidence standard to every candidate.
For each: published standard online pricing for the merchant country (percent_fee as a percentage such as 2.9, fixed_fee and monthly_fee in the primary currency, payout_days as typical business days). Use null for anything you could not confirm from an official page; never guess.
eligibility: "ineligible" only for a confirmed incompatibility (prohibited offer, unsupported merchant country, missing mandatory billing feature); "conditional" when it depends on underwriting or an unresolved requirement; "eligible" only when published terms support every offer type and market. Explain per offer and market in eligibility_notes.
Scores are 0-10 (higher is better) for offer and market fit, ease of integration, billing and operating tools, and customer checkout experience; null when you lack evidence.
source_url must be the official page the pricing came from. pricing_assumptions states the plan, card type and region assumed.`
  });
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