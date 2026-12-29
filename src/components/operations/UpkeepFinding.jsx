import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function UpkeepFinding({ finding, busy, onAction }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="rounded-xl border border-white/10 bg-slate-900 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="text-amber-300">{finding.area}</Badge>
        <h3 className="text-sm font-semibold text-white">{finding.title}</h3>
        <span className="ml-auto text-lg font-bold text-amber-400">{finding.count}</span>
      </div>
      <p className="mt-1 text-xs text-white/50">{finding.detail}</p>
      <ul className="mt-2 space-y-0.5 text-xs text-white/70">
        {finding.examples?.map((example) => <li key={example} className="truncate">• {example}</li>)}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {finding.fix && (
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              if (confirming) onAction('fix', finding.key);
              setConfirming(!confirming);
            }}
          >
            {confirming ? `Confirm: ${finding.fix.toLowerCase()}` : finding.fix}
          </Button>
        )}
        <Button asChild size="sm" variant="outline"><Link to={finding.link}>Review</Link></Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAction('dismiss', finding.key)}>Dismiss</Button>
      </div>
    </li>
  );
}