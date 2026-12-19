import type { SpeechAdapter } from './contracts.ts';

type VoiceInput = { text: string; voice?: string };

// Existing Base44 speech uses stored audio. Keep its input and result identical.
export function coreSpeechAdapter(generate: (input: VoiceInput) => Promise<{ url: string }>): SpeechAdapter<VoiceInput> {
  return { async synthesize(input) { return { kind: 'stored', output: await generate(input) }; } };
}