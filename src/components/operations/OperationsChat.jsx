import React, { useState } from "react";
import { Workflow, Gauge, Bot, Lightbulb, HeartHandshake, ShieldCheck, UserCog } from "lucide-react";
import AgentChatPanel from "@/components/agents/AgentChatPanel";
import { cn } from "@/lib/utils";

const AGENTS = [
  {
    name: "personal_executive_assistant",
    label: "Alexandar Sterling",
    role: "Personal Executive Assistant",
    icon: UserCog,
    blurb: "Your right hand — protects your interests, reviews anything that affects you, and acts on your behalf when you're away.",
    placeholder: "e.g. Review this and tell me whether it serves my interests..."
  },
  {
    name: "workflow_architect",
    label: "Elena Vasquez",
    role: "Workflow Architect",
    icon: Workflow,
    blurb: "Maps and redesigns end-to-end workflows across the production pipeline — stages, owners, hand-offs, and decision gates.",
    placeholder: "e.g. Map our manuscript-to-published workflow and show me where ownership is unclear..."
  },
  {
    name: "process_optimization",
    label: "Raj Malhotra",
    role: "Process Optimization Lead",
    icon: Gauge,
    blurb: "Finds friction, waste, and bottlenecks in existing processes and ranks improvements by impact vs. effort.",
    placeholder: "e.g. Where are books getting stuck, and what's the highest-impact fix?"
  },
  {
    name: "automation_architect",
    label: "Nina Okonkwo",
    role: "Automation Architect",
    icon: Bot,
    blurb: "Decides what should be automated, what stays manual, and specifies each automation as a build-ready blueprint.",
    placeholder: "e.g. Which parts of our distribution process should be automated?"
  },
  {
    name: "innovation_agent",
    label: "Julian Reyes",
    role: "Innovation Strategist",
    icon: Lightbulb,
    blurb: "Generates and pressure-tests new features, product lines, and revenue streams grounded in market reality.",
    placeholder: "e.g. What new revenue streams could we add for existing authors?"
  },
  {
    name: "retention_agent",
    label: "Sophie Bergman",
    role: "Author Retention Director",
    icon: HeartHandshake,
    blurb: "Tracks author engagement and churn risk, and designs interventions that restore writing momentum.",
    placeholder: "e.g. Which authors are at risk of churning, and what should we do about it?"
  },
  {
    name: "human_in_the_loop",
    label: "David Ashworth",
    role: "Governance & Oversight Officer",
    icon: ShieldCheck,
    blurb: "Governance gatekeeper — classifies action risk and prepares clear approval briefs before anything irreversible happens.",
    placeholder: "e.g. Review this proposed action and tell me if it needs my approval..."
  }
];

export default function OperationsChat({ showFounderAgents }) {
  // Alexandar Sterling is the Founder & CEO's personal assistant — nobody else sees him.
  const agents = AGENTS.filter((a) => a.name !== "personal_executive_assistant" || showFounderAgents);
  const [activeName, setActiveName] = useState(null);
  const active = agents.find((a) => a.name === activeName) ?? agents[0];

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {agents.map((a) => (
          <button
            key={a.name}
            onClick={() => setActiveName(a.name)}
            aria-pressed={a.name === active.name}
            title={a.role}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
              a.name === active.name
                ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                : "bg-slate-900 border-white/10 text-white/70 hover:border-white/25"
            )}
          >
            <a.icon className="w-3.5 h-3.5" aria-hidden="true" />{a.label}
          </button>
        ))}
      </div>
      <AgentChatPanel agent={active} />
    </>
  );
}