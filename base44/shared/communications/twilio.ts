import { probeState, type ConnectivityAdapter } from './contracts.ts';

export function twilioAdapter(config: { accountSid?: string; keySid?: string; keySecret?: string }, request = fetch): ConnectivityAdapter {
  return { async checkAccess() {
    const { accountSid, keySid, keySecret } = config;
    if (!accountSid || !keySid || !keySecret) return { state: 'not_configured' };
    if (!/^AC[a-f\d]{32}$/i.test(accountSid) || !/^SK[a-f\d]{32}$/i.test(keySid) || !/^[\x21-\x7e]+$/.test(keySecret)) return { state: 'invalid_configuration' };
    const start = Date.now();
    try {
      const response = await request(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json?PageSize=1`, {
        headers: { Authorization: `Basic ${btoa(`${keySid}:${keySecret}`)}`, Accept: 'application/json' },
        redirect: 'error', signal: AbortSignal.timeout(8000),
      });
      const json = /^application\/json\b/i.test(response.headers.get('content-type') || '');
      await response.body?.cancel();
      return { state: response.status === 200 && json ? 'reachable' : probeState(response.status), latency_ms: Date.now() - start };
    } catch {
      return { state: 'unavailable', latency_ms: Date.now() - start };
    }
  } };
}