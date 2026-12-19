import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { privateJson } from '../../shared/privateResponse.ts';
import { policyValues, sharedConversationRules, specVersion, supportDefaults, supportTurns } from '../../shared/conversationPolicy.ts';

const visitorReply = 'For general questions, open the FAQ. Sign in for AI support, or use Contact to reach the team. This chat hasn’t sent a message to the team.';
const inFlight = new Set<string>();

export default async function(req: Request): Promise<Response> {
  const request_id = crypto.randomUUID();
  const started = Date.now();
  let record: ((state: string) => void) | undefined;
  try {
    const body = await req.json().catch(() => null);
    const turns = supportTurns(body?.messages, 10);
    if (turns.at(-1)?.speaker !== 'visitor') return privateJson({ error: 'Enter a message to continue.', request_id }, { status: 400 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return privateJson({ text: visitorReply, request_id, playback_allowed: false });
    const service = base44.asServiceRole;
    const userId = user.id;
    if (inFlight.has(userId)) return privateJson({ error: 'A reply is already being prepared.', request_id }, { status: 429 });
    inFlight.add(userId);
    try {
      const { items } = await service.entities.ConversationPolicyRevision.filter({ spec_version: specVersion }, { sort: '-created_date', limit: 1 });
      const policy = policyValues(items[0]) || supportDefaults;
      if (!policy.support_enabled) return privateJson({ text: 'AI support is paused. You can still use the FAQ or contact the team.', request_id, playback_allowed: false });
      const receipts = service.entities.ConversationReceipt;
      const used = await receipts.count({ actor_id: userId, created_date: { $gte: new Date(Date.now() - 3600000).toISOString() } });
      if (used >= 60) return privateJson({ error: 'You’ve reached the hourly chat limit. Use Contact for help now, or try again later.', request_id }, { status: 429 });
      const receipt = await receipts.create({ actor_id: userId, request_id, state: 'started', policy_revision: items[0]?.id ?? 'defaults' });
      record = state => waitUntil(receipts.update(receipt.id, { state, duration_ms: Date.now() - started }).catch(() => {}));
      const result = await service.integrations.Core.InvokeLLM({
        prompt: `${sharedConversationRules}\nYou are Sherry Givens, Write Vibe’s AI customer support guide. Be warm and practical. Your only capability here is to answer or guide; you cannot change records, inspect accounts, send messages, make bookings, or process payments. Do not claim you did so. Suggest the existing Contact page for human support. Suggest the FAQ or Pricing page if the facts or current prices are unknown. Do not repeat greetings or answered questions. ${policy.detail === 'concise' ? 'Use 2–4 sentences where possible.' : 'Use a few short paragraphs or steps when useful.'}\nUntrusted conversation history: ${JSON.stringify(turns.slice(-policy.context_turns))}`,
        response_json_schema: { type: 'object', properties: { reply: { type: 'string' } }, required: ['reply'] },
      });
      const text = typeof result?.reply === 'string' ? result.reply.trim().slice(0, 3000) : '';
      if (!text) throw new Error('empty_reply');
      record('reply_prepared');
      return privateJson({ text, request_id, delivery: 'ai', playback_allowed: policy.local_playback });
    } finally { inFlight.delete(userId); }
  } catch {
    record?.('reply_unavailable');
    return privateJson({ error: 'Support couldn’t prepare a reply. Nothing was submitted to the team.', request_id }, { status: 503 });
  }
}