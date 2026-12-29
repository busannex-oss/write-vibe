import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import UpkeepFinding from '@/components/operations/UpkeepFinding';

export default function UpkeepSection() {
  const queryClient = useQueryClient();
  const review = useQuery({
    queryKey: ['consolidationReview'],
    queryFn: async () => (await base44.entities.ConsolidationReview.list('-created_date', 1))[0] || null,
  });
  const run = useMutation({
    mutationFn: ({ action, key }) => base44.functions.invoke('consolidationReview', { action, key }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['consolidationReview'] }),
  });
  const onAction = (action, key) => run.mutate({ action, key });

  const data = review.data;
  const dismissed = data?.dismissed_keys || [];
  const findings = (data?.findings || []).filter((f) => !dismissed.includes(f.key));
  const hidden = (data?.findings?.length || 0) - findings.length;

  return (
    <section aria-labelledby="upkeep-title" className="mb-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="upkeep-title" className="text-lg font-bold text-white">Consolidation Review</h2>
          <p className="text-xs text-white/40">
            Runs every morning. {data ? `Last checked ${new Date(data.ran_at).toLocaleString()}.` : 'Not run yet.'}
          </p>
        </div>
        <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => onAction('run')}>
          {run.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Check now
        </Button>
      </div>

      {run.isError && <p role="alert" className="mb-3 text-sm text-red-400">{run.error.response?.data?.error || run.error.message}</p>}
      {review.isError && <p role="alert" className="text-sm text-red-400">The review could not be loaded.</p>}
      {review.isPending && <Loader2 className="mx-auto h-6 w-6 animate-spin text-amber-400" />}
      {data && !findings.length && <p className="text-sm text-white/60">Nothing needs tidying.</p>}

      <ul className="grid gap-3 md:grid-cols-2">
        {findings.map((finding) => (
          <UpkeepFinding key={finding.key} finding={finding} busy={run.isPending} onAction={onAction} />
        ))}
      </ul>

      {hidden > 0 && (
        <Button size="sm" variant="link" className="mt-3 px-0" disabled={run.isPending} onClick={() => onAction('restore')}>
          Show {hidden} dismissed
        </Button>
      )}
    </section>
  );
}