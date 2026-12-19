import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import ConversationPolicyFields from '@/components/admin/ConversationPolicyFields';

const key = ['conversation-core-settings'];
const call = async data => (await base44.functions.invoke('conversationSettings', data)).data;

export default function ConversationCoreSettings() {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const { data, isPending, isError, refetch } = useQuery({ queryKey: key, queryFn: () => call({ action: 'read' }), enabled: open, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false });

  async function commit(action, revision_id) {
    setBusy(true); setNotice(''); setError('');
    try {
      cache.setQueryData(key, await call({ action, revision_id, values: draft, expected_revision: data.revisions[0]?.id ?? null }));
      setDraft(null); setNotice(action === 'restore' ? 'Policy restored as a new revision.' : 'Conversation settings saved.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save settings. Try again.');
    } finally { setBusy(false); }
  }

  return <details className="rounded-xl border border-white/15 bg-white/5 p-4 text-white" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">Conversation Core · Admin settings</summary>
    {!open ? null : isPending ? <p role="status" className="mt-3">Loading conversation policy…</p> : isError && !data ? <p role="alert" className="mt-3">Couldn’t load policy. <button className="underline" onClick={() => refetch()}>Try again</button></p> : <div className="mt-4 space-y-4">
      <p className="text-sm text-white/70">MMJ-ICII-20261003-001 · v{data.version}. Controls apply to signed-in customer support, not other agents. Guests use existing help pages.</p>
      <ConversationPolicyFields values={draft ?? data.effective} defaults={data.defaults} active={data.effective} disabled={busy} onChange={setDraft} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !draft} onClick={() => commit('save')}>Save policy</Button>
        <Button variant="outline" disabled={busy || !data.revisions.length} onClick={() => commit('restore', 'defaults')}>Restore defaults</Button>
        {error && <Button variant="outline" disabled={busy} onClick={() => { setDraft(null); setError(''); refetch(); }}>Reload saved settings</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}{notice && <p role="status" className="text-sm">{notice}</p>}
      <details><summary className="cursor-pointer text-sm">Recent revisions</summary>
        {!data.revisions.length && <p className="mt-2 text-sm text-white/70">No saved revisions. Defaults are active.</p>}
        {data.revisions.map((entry, index) => <div key={entry.id} className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/15 pt-2 text-sm">
          <span>{index === 0 ? 'Active · ' : ''}{new Date(entry.at).toLocaleString()} · {entry.support_enabled ? 'Enabled' : 'Paused'} · {entry.detail} · {entry.context_turns} messages · playback {entry.local_playback ? 'allowed' : 'off'}</span>
          <span className="text-xs text-white/65">Admin {entry.by}{entry.restored_from ? ' · Restored' : ''}</span>
          {index > 0 && <Button size="sm" variant="outline" disabled={busy} onClick={() => commit('restore', entry.id)}>Restore this revision</Button>}
        </div>)}
      </details>
      <details><summary className="cursor-pointer text-sm">Recent support operations</summary>
        <p className="mt-2 text-xs text-white/70">Up to 12 signed-in AI requests. A prepared reply is not confirmation that an action occurred.</p>
        <Button className="my-2" size="sm" variant="outline" disabled={busy || !!draft} onClick={() => refetch()}>Refresh operations</Button>
        {!data.operations?.length && <p className="text-sm text-white/70">No AI requests recorded.</p>}
        {data.operations?.map(event => <p key={event.id} className="break-words border-t border-white/15 py-2 text-xs">{new Date(event.at).toLocaleString()} · {event.state.replaceAll('_', ' ')}{Number.isFinite(event.ms) ? ` · ${event.ms} ms` : ''} · Policy {event.revision} · Receipt {event.id}</p>)}
      </details>
    </div>}
  </details>;
}