# Universal Communications Module — provider MCP handoff

Specification: MMJ-UTCFAM-20261211-001 v1.0.0. Inspection: 2026-12-19. The owner chose provider MCPs and deferred direct integration credentials. These connections belong in the owner's MCP client, not in Write Vibe's own MCP server. No account was connected, no provider action was run, and the existing app flows are unchanged.

## Connect in your MCP client

| Provider | Connection | What it can do |
|---|---|---|
| [Fish Audio Account MCP](https://docs.fish.audio/overview/mcp) | Add `https://api.fish.audio/mcp` using Streamable HTTP, then sign in with OAuth and select the intended Fish Audio team. No API key is required. | Works with the selected team's account. Start by checking the team and its credit balance before generating audio. Generation can use team credits. |
| [Twilio Docs MCP](https://www.twilio.com/docs/ai/mcp) | Add `https://mcp.twilio.com/docs` using Streamable HTTP. No sign-in is required. | Searches Twilio documentation. It cannot access your Twilio account, place calls, or send texts. |
| [Twilio Labs Alpha MCP](https://github.com/twilio-labs/mcp/blob/main/packages/mcp/README.md) | Optional later: the separate proof of concept runs locally in an MCP client that supports local servers and requires Twilio account credentials. Keep credentials in your local setup, never in chat or this repository. Start with a restricted key and read-only permissions. | Can operate on the account within the key's permissions. Leave it disconnected if you are deferring Twilio credentials. |

Adding these servers to an MCP client does not connect them to Write Vibe's background workflows, replace existing speech playback, or connect Fish Audio output to Twilio. The direct integration remains off; the skipped keys can be added later in Dashboard → Secrets if direct app access is resumed.

## Actual and draft flows

```text
Existing: Agent Profile → aiAssist → Base44 Core speech → stored audio URL → browser playback
Existing: support reply → browser's on-device speech (when available) or text
Existing: authorized app flows/workflows → Base44 email
Draft only: admin control → unwired communications function → Twilio inventory GET / Fish key introspection GET
Draft only: authorized host service (not wired) → Fish Audio TTS → MP3 byte stream
No Fish-to-Twilio connection, media endpoint, outbound provider action, or webhook is registered.
```

| Capability | Provider | Current implementation / user control | Draft path and dependencies | Data / operational owner | Evidence |
|---|---|---|---|---|---|
| Agent speech | Base44 | Agent Profile play action; existing authenticated gateway and voice selection | Provider-neutral compatibility adapter exists but is not wired | Text, voice, stored audio URL; app operator | Source inventory only; no regression test in this turn |
| Support voice | Browser | Local voice with text available; no provider credentials | Leave unchanged | On-device playback; app operator | Source inventory only |
| Email | Base44 | Existing workflows and authenticated feature paths | Leave unchanged | Email recipient and content; app operator | Source inventory only |
| Number inventory | Twilio | No app integration found | Read-only access probe; correct US1 account, key and inventory permission required | Inventory response discarded; provider admin | Documented endpoint, no account verification |
| Calls, SMS/MMS and callbacks | Twilio | No app integration found | Not implemented; verify product, number control, policy, callback registration and durable state first | Contact and delivery data; provider and app operators | Unknown account entitlement |
| Speech synthesis | Fish Audio | No app integration found | Server-only adapter for an authorized reference voice; scoped key, model entitlement and consent required | Approved text, reference voice and MP3 stream; provider and app operators | Provider documentation only; no key or audio tested |
| Audio handoff | Fish Audio → Twilio | None | A future TwiML Play path could consume hosted MP3, but authenticated transport, latency, caching, authorization and retention need verification | Generated audio; both provider operators | Format compatibility only, not a verified handoff |

## Changes, security and next steps

- Added draft server adapters and contracts under `base44/shared/communications/` and an unmounted admin panel at `src/components/admin/CommunicationsSettings.jsx`. No route, setting, provider connection, publishing flow, or active entry point changed. The app MCP configuration was inspected and still specifies OAuth; no MCP tools were added.
- Draft probes use fixed provider origins, read-only calls, timeouts, and narrow result fields. No credentials, signed links, full provider responses, or reference audio are returned to the browser by the draft adapters. Draft Fish synthesis does not infer a voice and does not retry; a future caller must enforce authorization, voice consent, input purpose and durable deduplication before invoking it. No webhook, queue, retention mechanism, delivery status, billing or alerting is implemented or claimed.
- If direct access is resumed: in Dashboard → Secrets add `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY_SID`, `TWILIO_API_KEY_SECRET`, and `FISH_API_KEY` for the intended environment. Use a restricted Twilio inventory key and dedicated scoped Fish `tts:write` key with a spend cap. Do not use these keys as webhook signing tokens. Keep production and nonproduction accounts and credentials separate. If provider-hosted MCP is chosen instead, use that provider's client consent/setup and do not assume app secrets are required.
- Before enabling delivery: establish data boundaries, sender/voice approval, consent and stop/opt-out rules, signed callback validation and replay handling, unique durable operation keys, bounded retry and recovery, normalized delivery states, scoped audit and retention controls. Test duplicate/late events and unknown outcomes before retrying. Do not use a public media URL as a shortcut. Keep outbound actions out of MCP until policy and test gates pass. Usage and costs are unverified; no figures were estimated.
- No runtime rollback is needed. The unattached direct-integration drafts remain paused. If returning to a direct rollout, keep the current Base44 speech path as the baseline, test one authorized flow before migration, then add authenticated probes and staged provider use.

Provider references inspected: [Twilio API keys](https://www.twilio.com/docs/iam/api-keys), [number inventory](https://www.twilio.com/docs/phone-numbers/api/incomingphonenumber-resource), [TwiML Play](https://www.twilio.com/docs/voice/twiml/play), [Fish key introspection](https://docs.fish.audio/api-reference/endpoint/apikey/get-self-api-key), [Fish TTS](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech), [Fish key scopes](https://docs.fish.audio/developer-guide/getting-started/api-keys-and-scopes). These are primary sources for their API contracts, not independent evidence about the app's provider accounts or runtime.
