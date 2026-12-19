import React from 'react';
import BackupWorkflowPolicy from '@/components/workflowmaster/BackupWorkflowPolicy';

export default function WorkflowDetail({ row, userId }) {
  const isBackup = row.id === 'daily_book_drafts_backup';
  return <article className="space-y-4 rounded-lg border border-border bg-card p-4">
    <header><h3 className="text-lg font-semibold">{row.name}</h3><p>{row.purpose}</p></header>
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <div><dt className="font-semibold">Permanent ID</dt><dd className="break-all">{row.id}</dd></div>
      <div><dt className="font-semibold">Trigger</dt><dd>{row.type.replaceAll('_', ' ')} · {row.trigger}</dd></div>
      <div><dt className="font-semibold">Engine status at discovery</dt><dd>{row.snapshotStatus}; current health not verified.</dd></div>
      <div><dt className="font-semibold">Owner and assignee</dt><dd>Not verified</dd></div>
    </dl>
    <div><h4 className="font-semibold">Step map from source</h4><ol className="list-decimal pl-5">{row.steps.split(' → ').map(step => <li key={step}>{step}</li>)}</ol></div>
    <details><summary className="cursor-pointer">Discovery evidence and control coverage</summary><p className="break-all text-sm">{row.source}</p><p className="text-sm">{isBackup ? 'Settings controls the backup entry gate only. Schedule, executor assignment, cancellation and reruns are not bound.' : 'Source-only discovery. Step conditions, assignments, execution history, and lifecycle edits require a supported engine binding. No lifecycle change can be made from this view.'}</p></details>
    {isBackup && <BackupWorkflowPolicy userId={userId} />}
  </article>;
}