import React, { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { masterRequest, workflowLink, masterError } from '@/components/workflowmaster/masterApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import WorkflowDetail from '@/components/workflowmaster/WorkflowDetail';
import WorkflowDraft from '@/components/workflowmaster/WorkflowDraft';

export default function WorkflowMaster({ userId }) {
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const [reverse, setReverse] = useState(false);
  const id = params.get('workflow');
  const found = useQuery({ queryKey: ['workflow-master-inventory', userId], queryFn: () => masterRequest('discover') });
  const drafts = useInfiniteQuery({ queryKey: ['workflow-master-drafts', userId], queryFn: ({ pageParam }) => masterRequest('drafts', { cursor: pageParam }), initialPageParam: '', getNextPageParam: page => page.next_cursor || undefined });
  const source = found.data?.inventory || [];
  const saved = (drafts.data?.pages || []).flatMap(page => page.items).map(row => ({ ...row, type: 'draft', purpose: row.definition.purpose, snapshotStatus: 'Draft only', owner: row.definition.owner?.name }));
  const row = source.find(item => item.id === id);
  const rows = [...source, ...saved].filter(item => (kind === 'all' || kind === item.type) && `${item.name} ${item.purpose} ${item.owner || ''}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => (reverse ? -1 : 1) * a.name.localeCompare(b.name));
  return <section aria-label="Workflow Master" className="space-y-4 text-foreground">
    <header className="space-y-2"><h2 className="text-xl font-semibold">Workflow Master</h2><p className="text-sm">Review discovered workflows, plan changes, and control the backup entry gate.</p></header>
    {id ? <><Link className="text-primary underline" to={workflowLink()}>Back to workflow inventory</Link>{row ? <WorkflowDetail row={row} userId={userId} /> : id === 'new' || (found.isSuccess && !source.some(item => item.id === id)) ? <WorkflowDraft key={id} id={id} userId={userId} /> : <p role="status">{found.isError ? masterError(found.error) : 'Loading workflow…'}</p>}</> : <>
      <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={found.isFetching} onClick={() => found.refetch()}>{found.isFetching ? 'Reading inventory…' : 'Discover Workflows'}</Button><Button asChild><Link to={workflowLink('new')}>Add Workflow</Link></Button></div>
      <p className="text-sm" role="status">{found.data ? `${source.length} native definitions in the source snapshot (${found.data.inventoryDate}). Refresh re-reads that snapshot; it does not scan live integrations or run workflows.` : 'Loading source inventory…'}</p>
      <div className="flex flex-wrap items-end gap-3"><label className="space-y-1">Search loaded workflows<Input value={search} onChange={e => setSearch(e.target.value)} /></label><label className="space-y-1">Trigger or record type<select className="block rounded border p-2" value={kind} onChange={e => setKind(e.target.value)}><option value="all">All</option><option value="scheduled">Scheduled</option><option value="entity">Record events</option><option value="app_user_auth">Signup</option><option value="draft">Drafts</option></select></label><Button variant="outline" onClick={() => setReverse(!reverse)}>Name {reverse ? 'Z–A' : 'A–Z'}</Button></div>
      {(found.isError || drafts.isError) && <p role="alert">{masterError(found.error || drafts.error)} <Button variant="outline" onClick={() => { found.refetch(); drafts.refetch(); }}>Retry</Button></p>}
      {!rows.length && found.isSuccess && drafts.isSuccess && <p>No matching workflows.</p>}
      <ul className="grid gap-2">{rows.map(item => <li key={item.id} className="rounded-lg border border-border bg-card p-3"><Link className="font-semibold text-primary underline" to={workflowLink(item.id)}>{item.name}</Link><p className="text-sm">{item.purpose}</p><p className="text-xs">{item.snapshotStatus} · {item.binding || 'No execution binding'}{item.owner ? ` · ${item.owner}` : ''}</p></li>)}</ul>
      {drafts.hasNextPage && <Button variant="outline" disabled={drafts.isFetchingNextPage} onClick={() => drafts.fetchNextPage()}>Load more drafts</Button>}
    </>}
  </section>;
}