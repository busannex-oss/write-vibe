import React from "react";
import { Sparkles, ClipboardList, Users, MessageSquare, Workflow } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { isFounder } from "@/lib/founder";
import PageSection from "@/components/operations/PageSection";
import OperationsToolsMenu from "@/components/operations/OperationsToolsMenu";
import OperationsChat from "@/components/operations/OperationsChat";
import UpkeepSection from "@/components/operations/UpkeepSection";
import TaskAssignments from "@/components/operations/TaskAssignments";
import DecisionAuditLog from "@/components/operations/DecisionAuditLog";
import AgentStructureTable from "@/components/operations/AgentStructureTable";
import ActiveWorkflowGroups from "@/components/operations/ActiveWorkflowGroups";
import BookBackupsSection from "@/components/operations/BookBackupsSection";

export default function OperationsAgents() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["user"],
    queryFn: () => base44.auth.me(),
    staleTime: 60000
  });

  if (isLoading) return null;
  const isAdmin = user?.role === "admin";
  const founder = isFounder(user);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Operations Agents</h1>
          <p className="text-white/40 text-sm mt-1">Everything in one place. Open the section you need.</p>
        </div>
        {isAdmin && <OperationsToolsMenu />}
      </div>

      {isAdmin && <>
        <PageSection icon={Sparkles} title="Needs attention" description="Duplicates, overdue items and errors" defaultOpen>
          <UpkeepSection />
        </PageSection>
        <PageSection icon={ClipboardList} title="Tasks & decisions" description="Who is assigned to what, and how it was decided">
          <TaskAssignments userId={user.id} showFounderAgents={founder} />
          <h3 className="pt-2 font-semibold text-white">Decision history</h3>
          <DecisionAuditLog />
        </PageSection>
      </>}

      <PageSection icon={MessageSquare} title="Chat with an agent" description="Ask your operations team" defaultOpen={!isAdmin}>
        <OperationsChat showFounderAgents={founder} />
      </PageSection>
      <PageSection icon={Users} title="Agent team" description="Roles, teams and governance levels">
        <AgentStructureTable showFounderAgents={founder} />
      </PageSection>

      {isAdmin && (
        <PageSection icon={Workflow} title="Workflows & backups" description="Active automations and saved book drafts">
          <ActiveWorkflowGroups userId={user.id} />
          <h3 className="pt-2 font-semibold text-white">Daily book backups</h3>
          <BookBackupsSection />
        </PageSection>
      )}
    </div>
  );
}