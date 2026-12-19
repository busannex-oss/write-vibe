// Provider-neutral, server-side contracts. A host authorizes work before calling an adapter.
export type ProbeState = 'not_configured' | 'invalid_configuration' | 'reachable' | 'access_denied' | 'throttled' | 'unavailable';
export type ProbeResult = { state: ProbeState; latency_ms?: number; speech_scope?: boolean };
export type ConnectivityAdapter = { checkAccess: () => Promise<ProbeResult> };
export type SpeechResult = { kind: 'stored'; output: { url: string } } | { kind: 'stream'; mediaType: 'audio/mpeg'; body: ReadableStream<Uint8Array> };
export type SpeechAdapter<T> = { synthesize: (request: T) => Promise<SpeechResult> };
// Only create this grant after the host verifies purpose, subject, environment and voice rights.
export type ApprovedSpeech = { text: string; permittedVoiceId: string; language?: string; signal?: AbortSignal };

export function probeState(status: number): ProbeState {
  if (status === 401 || status === 403 || status === 404) return 'access_denied';
  if (status === 429) return 'throttled';
  return 'unavailable';
}