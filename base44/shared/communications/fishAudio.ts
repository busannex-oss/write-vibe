import { probeState, type ApprovedSpeech, type ConnectivityAdapter, type SpeechAdapter } from './contracts.ts';

export function fishAudioAdapter(key: string | undefined, request = fetch): ConnectivityAdapter & SpeechAdapter<ApprovedSpeech> {
  const headers = () => ({ Authorization: `Bearer ${key}` });
  return {
    async checkAccess() {
      if (!key) return { state: 'not_configured' };
      const start = Date.now();
      try {
        const response = await request('https://api.fish.audio/apikey/self', {
          headers: { ...headers(), Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(8000),
        });
        if (response.status !== 200) {
          await response.body?.cancel();
          return { state: probeState(response.status), latency_ms: Date.now() - start };
        }
        const { key_type, effective_scopes } = await response.json();
        if (!['scoped', 'classic'].includes(key_type) || !Array.isArray(effective_scopes)) throw new Error('Unexpected key metadata.');
        return { state: 'reachable', latency_ms: Date.now() - start, speech_scope: effective_scopes.includes('tts:write') };
      } catch {
        return { state: 'unavailable', latency_ms: Date.now() - start };
      }
    },
    async synthesize({ text, permittedVoiceId, language, signal }) {
      if (!key || !/^[a-f\d]{32}$/i.test(permittedVoiceId) || typeof text !== 'string' || !text.trim() || text.length > 1000) {
        throw new Error('Missing approved speech configuration or invalid text.');
      }
      const timeout = AbortSignal.timeout(20000);
      let response: Response;
      try {
        response = await request('https://api.fish.audio/v1/tts', {
          method: 'POST', redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          headers: { ...headers(), 'Content-Type': 'application/json', model: 's3-pro', Accept: 'audio/mpeg' },
          body: JSON.stringify({ text, reference_id: permittedVoiceId, format: 'mp3', language }),
        });
      } catch { throw new Error('Speech outcome unknown. Do not automatically retry.'); }
      if (!response.ok || !response.body || !/^audio\/mpeg\b/i.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel().catch(() => {});
        throw new Error('Speech provider did not return usable audio.');
      }
      return { kind: 'stream', mediaType: 'audio/mpeg', body: response.body };
    },
  };
}