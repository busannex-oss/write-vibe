import React from "react";
import { Check, ChevronDown, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { isUnlocked } from "@/components/book/editorSteps";

export default function ToolGroup({ group, book, activeId, open, onToggle, onSelect }) {
  return (
    <div>
      <button onClick={onToggle} aria-expanded={open}
        className="flex w-full items-center justify-between rounded-lg px-3 py-2 font-serif text-base text-white/60 hover:text-white">
        {group.label}
        <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} />
      </button>
      {open && group.items.map((item) => {
        const locked = !!item.isDone && !isUnlocked(item, book);
        return (
          <button key={item.id} onClick={() => onSelect(item.id)} disabled={locked}
            aria-current={activeId === item.id ? "page" : undefined}
            className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm",
              activeId === item.id ? "bg-amber-500/15 text-amber-300" : "text-white/70 hover:bg-white/5 hover:text-white",
              "disabled:cursor-not-allowed disabled:text-white/25")}>
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {locked ? <Lock className="h-3 w-3" aria-label="Locked" />
              : item.isDone?.(book) && <Check className="h-3.5 w-3.5 text-emerald-400/70" aria-label="Done" />}
          </button>
        );
      })}
    </div>
  );
}