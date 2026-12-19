import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { masterError, masterRequest, workflowLink } from '@/components/workflowmaster/masterApi';
import WorkflowStepEditor from '@/components/workflowmaster/WorkflowStepEditor';

export default function WorkflowDraft({ id, userId }) {
  const navigate = useNavigate(), qc = useQueryClient();
  const queryKey = ['workflow-master-draft', userId, id];
  const draft = useQuery({ queryKey, queryFn: () => masterRequest('draft', { id }), enabled: id !== 'new' });
  const [edit, setEdit] = useState(null), [notice, setNotice] = useState('');
  const record = draft.data?.record;
  const values = edit ?? { revision: record?.revision, name: record?.name || '', purpose: record?.definition.purpose || '', outcome: record?.definition.outcome || '', steps: record?.definition.steps || [{ label: '', key: 'initial' }], assignToMe: false, reason: '' };
  const mutate = useMutation({ mutationFn: ({ action, payload }) => masterRequest(action, payload), onSuccess: (data, vars) => {
    if (!data.record) { setNotice(data.message); return; }
    qc.setQueryData(['workflow-master-draft', userId, data.record.id], data);
    qc.invalidateQueries({ queryKey: ['workflow-master-drafts', userId] });
    setEdit(null); setNotice('Draft saved. It cannot run until a compatible adapter is connected.');
    if (vars.payload.id !== data.record.id) navigate(workflowLink(data.record.id), { replace: id === 'new' });
  }});
  const update = fields => { setEdit({ ...values, ...fields }); setNotice(''); mutate.reset(); };
  const submit = action => mutate.mutate({ action, payload: { ...values, id: id === 'new' ? undefined : id } });
  if (id !== 'new' && draft.isPending) return <p role="status">Loading draft…</p>;
  if (draft.isError) return <p role="alert">{masterError(draft.error)} <Button variant="outline" onClick={() => draft.refetch()}>Reload draft</Button></p>;
  return <article className="space-y-4 rounded-lg border border-border bg-card p-4">
    <h3 className="text-lg font-semibold">{record ? 'Edit workflow draft' : 'Add workflow draft'}</h3>
    <p className="text-sm">{record ? `Revision ${record.revision} · Owner: ${record.definition.owner?.name || 'Unassigned'}` : 'New workflows start as drafts.'} Drafts never schedule, publish, or execute work.</p>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); submit('save_draft'); }}>
      <fieldset disabled={mutate.isPending} className="space-y-3">
        <label className="block">Name<Input required maxLength={120} value={values.name} onChange={e => update({ name: e.target.value })} /></label>
        <label className="block">Purpose<Textarea maxLength={800} value={values.purpose} onChange={e => update({ purpose: e.target.value })} /></label>
        <label className="block">Completion criteria<Textarea maxLength={800} value={values.outcome} onChange={e => update({ outcome: e.target.value })} /></label>
        <label className="flex gap-2"><input type="checkbox" checked={values.assignToMe} onChange={e => update({ assignToMe: e.target.checked })} /> Assign ownership to me (no new permissions)</label>
        <WorkflowStepEditor steps={values.steps} onChange={steps => update({ steps })} />
        {record && <label className="block">Change reason<Input maxLength={300} value={values.reason} onChange={e => update({ reason: e.target.value })} /></label>}
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => submit('validate_draft')}>Validate draft</Button><Button type="submit">Save draft</Button>
        {record && <Button type="button" variant="outline" onClick={() => mutate.mutate({ action: 'save_draft', payload: { ...values, name: `${values.name.slice(0, 113)} (copy)`, steps: values.steps.map(({ label }) => ({ label })) } })}>Duplicate as draft</Button>}</div>
      </fieldset>
    </form>
    {notice && <p role="status">{notice}</p>}{mutate.isError && <p role="alert">{masterError(mutate.error)}</p>}
    {record?.history?.length > 0 && <details><summary className="cursor-pointer">Revision history</summary><ul>{[...record.history].reverse().map(item => <li key={item.marker}>Rev {item.revision} · {item.reason} · {new Date(item.at).toLocaleString()} <details><summary>Before and after</summary><pre className="whitespace-pre-wrap break-all">{JSON.stringify({ before: item.before, after: item.after }, null, 2)}</pre></details></li>)}</ul></details>}
  </article>;
}