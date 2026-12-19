import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bot, BookOpen, ChevronDown, Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { masterRequest, workflowLink } from '@/components/workflowmaster/masterApi';

const groups = [
  { label: 'Agents', icon: Bot, ids: 'agent_network_evolution_cycle agent_network_maintenance_cycle agent_network_production_cycle agent_tasks_runner daily_ai_agent_audit pea_major_change_alert sop_advisory_board_review stale_reviews_notify_chief_of_staff daily_team_summary_delivery minutes_drive_export log_sop_activity monthly_auto_generate_platform_documents' },
  { label: 'Publishing', icon: BookOpen, ids: 'advisory_review_completed_send_insight_to_book_editor chapter_version_drive_export daily_book_drafts_backup daily_media_production_health_report log_book_activity publish_scheduled_blog_posts' },
  { label: 'Marketing', icon: Megaphone, ids: 'book_status_linkedin_draft chapter_finished_social_post daily_social_media_push hot_lead_sequence new_post_newsletter new_post_social_share new_member_to_crm new_member_onboarding new_user_welcome_from_sherry newsletter_signup_to_crm weekly_nurture_cycle' },
];

export default function ActiveWorkflowGroups({ userId, category }) {
  const inventory = useQuery({ queryKey: ['workflow-master-inventory', userId], queryFn: () => masterRequest('discover') });
  const active = (inventory.data?.inventory ?? []).filter(row => row.snapshotStatus === 'Active at discovery');

  return <section className="mb-6 space-y-3" aria-labelledby={`operations-workflows-${category}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id={`operations-workflows-${category}`} className="text-lg font-bold text-foreground">Active Workflows</h2>
      <Button asChild variant="outline" size="sm"><Link to={workflowLink()}>Open Workflow Master</Link></Button>
    </div>
    {inventory.isPending ? <p role="status" className="text-sm text-muted-foreground">Loading workflows…</p>
      : inventory.isError ? <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">Couldn’t load the workflow inventory. <Button variant="outline" size="sm" onClick={() => inventory.refetch()}>Retry</Button></div>
      : <>
        <p className="text-sm text-muted-foreground">Active at discovery ({inventory.data.inventoryDate}). This is an inventory snapshot, not live run status.</p>
        <div className="space-y-2">
          {groups.filter(({ label }) => label.toLowerCase() === category).map(({ label, icon: Icon, ids }) => {
            const members = ids.split(' ');
            const rows = active.filter(row => members.includes(row.id)).sort((a, b) => a.name.localeCompare(b.name));
            return <details key={label} className="group rounded-lg border border-border bg-card">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <Icon className="h-4 w-4 text-primary" aria-hidden="true" />{label}
                <span className="ml-auto font-normal text-muted-foreground">{rows.length}</span>
                <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" />
              </summary>
              {rows.length ? <ul className="divide-y divide-border border-t border-border px-4">
                {rows.map(row => <li key={row.id}><Link to={workflowLink(row.id)} className="block py-2.5 text-sm text-card-foreground hover:text-primary hover:underline">{row.name}</Link></li>)}
              </ul> : <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">No active workflows at discovery.</p>}
            </details>;
          })}
        </div>
      </>}
  </section>;
}