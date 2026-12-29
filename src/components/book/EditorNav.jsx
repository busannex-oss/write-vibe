import React from "react";
import { Check, Lock, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { isUnlocked } from "@/components/book/editorSteps";

const GROUPS = ["Write", "Design", "Publish", "Market", "Collaborate"];
const isLocked = (item, book) => !!item.isDone && !isUnlocked(item, book);

// Two tidy rows: stage tabs, then the tools that belong to the open stage.
export default function EditorNav({ steps, tools, book, activeId, onSelect, showAdvanced, onToggleAdvanced }) {
  const groups = GROUPS.map((label) => ({
    label,
    items: [...steps, ...tools].filter((item) => item.stage === label),
  })).filter((group) => group.items.length);
  const activeGroup = groups.find((g) => g.items.some((item) => item.id === activeId));
  const done = steps.filter((s) => s.isDone(book)).length;
  const advancedLabel = showAdvanced ? "Fewer tools" : "More tools";

  return (
    <nav aria-label="Book tools" className="shrink-0 border-b border-white/10 bg-slate-950/40 px-2 md:px-6">
      <div className="flex items-center gap-3 border-b border-white/5">
        <div className="flex flex-1 overflow-x-auto">
          {groups.map((group) => {
            const first = group.items.find((item) => !isLocked(item, book));
            return (
              <button key={group.label} onClick={() => onSelect(first.id)} disabled={!first}
                aria-current={group === activeGroup ? "true" : undefined}
                className={cn("shrink-0 border-b-2 px-3 py-3 font-serif text-base md:px-5",
                  group === activeGroup ? "border-amber-400 text-white" : "border-transparent text-white/45 hover:text-white",
                  "disabled:cursor-not-allowed disabled:text-white/20")}>
                {group.label}
              </button>
            );
          })}
        </div>
        <span className="hidden text-xs text-white/35 md:inline">{done} of {steps.length} steps done</span>
        <button onClick={onToggleAdvanced} aria-label={advancedLabel} aria-pressed={showAdvanced}
          className={cn("flex shrink-0 items-center gap-1.5 p-2 text-xs hover:text-white", showAdvanced ? "text-amber-300" : "text-white/40")}>
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{advancedLabel}</span>
        </button>
      </div>

      <div className="flex gap-1 overflow-x-auto py-2">
        {activeGroup?.items.map((item) => (
          <button key={item.id} onClick={() => onSelect(item.id)} disabled={isLocked(item, book)}
            aria-current={activeId === item.id ? "page" : undefined}
            className={cn("flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm",
              activeId === item.id ? "bg-amber-500/15 text-amber-300" : "text-white/60 hover:bg-white/5 hover:text-white",
              "disabled:cursor-not-allowed disabled:text-white/25")}>
            <item.icon className="h-4 w-4" />
            {item.label}
            {isLocked(item, book) ? <Lock className="h-3 w-3" aria-label="Locked" />
              : item.isDone?.(book) && <Check className="h-3.5 w-3.5 text-emerald-400/70" aria-label="Done" />}
          </button>
        ))}
      </div>
    </nav>
  );
}