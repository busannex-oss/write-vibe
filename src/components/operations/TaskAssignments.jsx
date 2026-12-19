import React from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import AgentNameLink from '@/components/agents/AgentNameLink';
import { findAgent } from '@/lib/agentDirectory';
import { STATUS_STYLES } from '@/lib/agentTasks';

export default function TaskAssignments({ userId, showFounderAgents }) {
  const tasks = useInfiniteQuery({
    queryKey: ['agent-tasks', 'operations-assignments', userId],
    queryFn: ({ pageParam }) => base44.entities.AgentTask.list({ sort: '-updated_date', limit: 20, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null,
    getNextPageParam: page => page.has_more ? page.next_cursor || undefined : undefined,
  });
  const rows = tasks.data?.pages.flatMap(page => page.items) ?? [];
  return (
    <section className="mb-8 space-y-3" aria-labelledby="task-assignments">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 id="task-assignments" className="text-lg font-bold">Task Assignments</h2><p className="text-sm text-muted-foreground">See who is assigned to each task, with the most recently updated tasks first.</p></div>
        <Button asChild variant="outline" size="sm"><Link to="/AgentTasks">Manage tasks</Link></Button>
      </div>
      {tasks.isPending && <p role="status" className="text-sm text-muted-foreground">Loading assignments…</p>}
      {tasks.isError && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">Couldn’t load assignments. <Button variant="outline" size="sm" onClick={() => tasks.isFetchNextPageError ? tasks.fetchNextPage() : tasks.refetch()}>Retry</Button></div>}
      {tasks.isSuccess && !rows.length && <p className="text-sm text-muted-foreground">No tasks yet.</p>}
      {rows.length > 0 && <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-muted-foreground"><tr><th scope="col" className="px-4 py-2">Task</th><th scope="col" className="px-4 py-2">Assigned to</th><th scope="col" className="px-4 py-2">Status</th></tr></thead>
          <tbody>{rows.map(task => {
            const agent = findAgent(task.agent_key) || findAgent(task.agent_name);
            const restricted = agent?.key === 'personal_executive_assistant' && !showFounderAgents;
            return <tr key={task.id} className="border-t border-border">
              <th scope="row" className="px-4 py-3 font-medium">{task.title}</th>
              <td className="px-4 py-3">{restricted ? 'Restricted assignee' : agent || task.agent_name ? <AgentNameLink name={agent?.key || task.agent_name} /> : task.agent_key ? <span className="text-muted-foreground">{task.agent_key.replaceAll('_', ' ')}</span> : <span className="text-muted-foreground">Unassigned</span>}</td>
              <td className="px-4 py-3"><span className={`inline-block rounded px-2 py-0.5 capitalize ${STATUS_STYLES[task.status] || 'bg-muted text-muted-foreground'}`}>{task.status?.replaceAll('_', ' ') || 'Not set'}</span></td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
      {tasks.hasNextPage && !tasks.isFetchNextPageError && <Button variant="outline" size="sm" disabled={tasks.isFetchingNextPage} onClick={() => tasks.fetchNextPage()}>{tasks.isFetchingNextPage ? 'Loading…' : 'Load more tasks'}</Button>}
    </section>
  );
}