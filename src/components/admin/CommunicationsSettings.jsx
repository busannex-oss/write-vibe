import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';

const labels = {
  not_configured: 'Credentials needed', invalid_configuration: 'Check credential format',
  reachable: 'Read-only access verified', access_denied: 'Access denied or account not found',
  throttled: 'Provider rate limit reached', unavailable: 'Provider unavailable or unexpected response',
};

export default function CommunicationsSettings() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function check() {
    setBusy(true); setError(''); setResult(null);
    try {
      setResult((await base44.functions.invoke('communications', { action: 'checkAccess' })).data);
    } catch (err) {
      setError(err.response?.status === 429 ? 'Please wait 15 seconds before checking again.' : 'Couldn’t check provider access. Try again.');
    } finally { setBusy(false); }
  }

  return <details className="rounded-xl border border-white/15 bg-white/5 p-4 text-white">
    <summary className="cursor-pointer font-semibold">Communications · Admin settings</summary>
    <div className="mt-4 space-y-4">
      <p className="text-sm text-white/70">Checks use this deployment’s credentials from Dashboard → Secrets. They don’t send messages, place calls, or generate audio.</p>
      <dl className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        {[['twilio', 'Twilio', 'Phone-number inventory access'], ['fish_audio', 'Fish Audio', 'API key access']].map(([id, name, capability]) => {
          const status = result?.providers?.[id];
          return <div key={id} className="rounded-lg border border-white/10 p-3">
            <dt className="font-medium">{name}</dt><dd className="text-xs text-white/60">{capability}</dd>
            <dd className="mt-2 text-sm">{status ? labels[status.state] : busy ? 'Checking…' : 'Not checked'}{Number.isFinite(status?.latency_ms) ? ` · ${status.latency_ms} ms` : ''}</dd>
            {typeof status?.speech_scope === 'boolean' && <dd className="text-xs text-white/70">{status.speech_scope ? 'Speech permission reported; synthesis not tested.' : 'Speech permission not reported by this key.'}</dd>}
          </div>;
        })}
      </dl>
      <Button type="button" variant="outline" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check provider access'}</Button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {result && <p className="text-xs text-white/60">Checked {new Date(result.checked_at).toLocaleString()} · Reference {result.request_id}</p>}
      <p className="text-sm text-white/70">Existing app voice and email are unchanged. Twilio delivery, callbacks, and Fish Audio playback are not enabled.</p>
    </div>
  </details>;
}