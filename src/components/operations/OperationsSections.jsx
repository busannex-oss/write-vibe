import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, BookOpen, Megaphone, Sparkles } from 'lucide-react';
import UpkeepSection from '@/components/operations/UpkeepSection';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ActiveWorkflowGroups from '@/components/operations/ActiveWorkflowGroups';

const sections = [
  { id: 'agents', label: 'Agents', icon: Bot, links: [['Agent Control Center', '/AgentControlCenter'], ['Conversation Core', '/Settings?tab=conversation']] },
  { id: 'publishing', label: 'Publishing', icon: BookOpen, links: [['Publishing Calendar', '/PublishingCalendar'], ['Distribution Dashboard', '/DistributionDashboard']] },
  { id: 'marketing', label: 'Marketing', icon: Megaphone, links: [['Blog Manager', '/BlogManager'], ['CRM', '/CRM']] },
  { id: 'upkeep', label: 'Upkeep', icon: Sparkles, links: [] },
];

export default function OperationsSections({ user, agents, publishing }) {
  const isAdmin = user?.role === 'admin';
  const visible = isAdmin ? sections : sections.slice(0, 1);
  const content = { agents, publishing, upkeep: <UpkeepSection /> };

  return (
    <Tabs defaultValue="agents">
      <TabsList aria-label="Operations sections" className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1 border border-border">
        {visible.map(({ id, label, icon: Icon }) => (
          <TabsTrigger key={id} value={id} className="min-h-10 flex-1 gap-2 sm:flex-none sm:px-5">
            <Icon className="h-4 w-4" aria-hidden="true" />{label}
          </TabsTrigger>
        ))}
      </TabsList>
      {visible.map(({ id, label, links }) => (
        <TabsContent key={id} value={id} forceMount className="data-[state=inactive]:hidden">
          {isAdmin && links.length > 0 && <>
            <nav aria-label={`${label} tools`} className="mb-4 flex flex-wrap gap-2">
              {links.map(([title, path]) => <Button key={path} asChild variant="outline" size="sm"><Link to={path}>{title}</Link></Button>)}
            </nav>
            <ActiveWorkflowGroups userId={user.id} category={id} />
          </>}
          {content[id]}
        </TabsContent>
      ))}
    </Tabs>
  );
}