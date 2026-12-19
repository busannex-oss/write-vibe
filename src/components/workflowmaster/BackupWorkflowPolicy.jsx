import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { masterError, masterRequest } from '@/components/workflowmaster/masterApi';

export default function BackupWorkflowPolicy({ userId }) {
  const query = useQuery({ queryKey: ['workflow-master-backup', userId], queryFn: () => masterRequest('backup'), retry: (count, error) => error?.response?.status !== 403 && count < 2 });
  const [choice, setChoice] = useState(null), [reason, setReason] = useState(''), [preview, setPreview] = useState(null), [message, setMessage] = useState('');
  const action = useMutation({ mutationFn: (fields) => masterRequest(fields.action, fields), onSuccess: (result, vars) => {
    if (vars.action === 'backup_preview') setPreview({ ...result.plan, base: vars.revision });
    else { setChoice(null); setPreview(null); setReason(''); setMessage('Policy saved. Waiting for the backup executor to acknowledge it.'); query.refetch(); }
  }});
  if (query.isPending) return <p role="status">Loading backup policy…</p>;
  if (query.error?.response?.status === 403) return <p className="border-t border-border pt-4 text-sm text-muted-foreground">Level 1: only the human system owner can access backup policy settings.</p>;
  if (query.isError) return <p role="alert">{masterError(query.error)} <Button variant="outline" onClick={() => query.refetch()}>Reload</Button></p>;
  const { plan, policy, receipts } = query.data;
  const paused = choice ?? plan.paused;
  const acknowledged = receipts.some(receipt => receipt.revision === plan.revision);
  const updateChoice = value => { setChoice(value); setPreview(null); setMessage(''); action.reset(); };
  return <section aria-label="Backup policy" className="space-y-3 border-t border-border pt-4">
    <h4 className="font-semibold">Backup entry policy</h4>
    <p>Configured: <strong>{plan.paused ? 'Paused' : 'Running'}</strong> · Revision {plan.revision} · {acknowledged ? 'Executor observed this revision' : 'No recent executor acknowledgment'}</p>
    <p className="text-sm">{policy ? 'Source: published workflow policy.' : 'Source: built-in default. Policy record not installed.'} Pausing skips new backup work before it reads any books; already-started backups can finish. The scheduler itself keeps its schedule.</p>
    <fieldset disabled={action.isPending || !policy} className="space-y-3 disabled:opacity-60">
      <label className="block">Next policy<select className="ml-2 rounded border p-2" value={String(paused)} onChange={e => updateChoice(e.target.value === 'true')}><option value="false">Running</option><option value="true">Paused</option></select></label>
      <label className="block">Change reason<Input maxLength={300} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => action.mutate({ action: 'backup_preview', paused, revision: plan.revision })}>Dry-run policy</Button><Button disabled={!preview || preview.base !== plan.revision || paused === plan.paused || !reason.trim()} onClick={() => action.mutate({ action: 'publish_backup', paused, revision: preview.base, reason })}>Publish {paused ? 'pause' : 'resume'}</Button></div>
    </fieldset>
    {preview && <p role="status">Preview: {plan.paused ? 'Paused' : 'Running'} → {preview.paused ? 'Paused' : 'Running'}. {preview.next}. No backup was executed.</p>}
    {message && <p role="status">{message}</p>}{action.isError && <p role="alert">{masterError(action.error)}</p>}
    <details><summary className="cursor-pointer">Policy revision history</summary><p className="text-sm">To restore a previous setting, select it above, dry-run and publish a new revision.</p>
      <ul>{[...(policy?.history || [])].reverse().map(event => <li className="text-sm" key={event.marker}>Rev {event.revision}: {event.before.paused ? 'Paused' : 'Running'} → {event.after.paused ? 'Paused' : 'Running'} · {event.reason} · {new Date(event.at).toLocaleString()} · Actor {event.actor_id}</li>)}</ul></details>
    <details><summary className="cursor-pointer">Recent executor evidence</summary><Button size="sm" variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}>Refresh evidence</Button>
      {receipts.length ? <ul>{receipts.map(item => <li className="text-sm" key={item.id}>{new Date(item.created_date).toLocaleString()} · Rev {item.revision} · {item.outcome.replaceAll('_', ' ')}{item.book_count != null ? ` (${item.book_count} books)` : ''} · {item.observation_id}</li>)}</ul> : <p className="text-sm">No live evidence recorded. A started entry alone does not establish success.</p>}</details>
  </section>;
}