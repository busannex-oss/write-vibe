import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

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

// Narrow, app-specific operation: researches processors for the owner's business profile.
// Admin-only, matching the admin-only PaymentBusinessProfile / PaymentProvider records it serves.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const profile = body?.profile;
    if (!profile || typeof profile !== 'object') {
      return Response.json({ error: 'Business profile required' }, { status: 400 });
    }

    const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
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

    return Response.json({ providers: res?.providers || [] });
  } catch (error) {
    console.error('researchPaymentProviders failed:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}