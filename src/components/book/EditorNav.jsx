import React from "react";
import { Check, Lock, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isUnlocked } from "@/components/book/editorSteps";

const GROUPS = ["Write", "Design", "Publish", "Market", "Collaborate"];

// One grouped list of every tool: a side panel on wide screens, a single menu on phones.
export default function EditorNav({ steps, tools, book, activeId, onSelect, showAdvanced, onToggleAdvanced }) {
  const groups = GROUPS.map((label) => ({
    label,
    items: [...steps, ...tools].filter((item) => item.stage === label),
  })).filter((group) => group.items.length);
  const done = steps.filter((s) => s.isDone(book)).length;
  const locked = (item) => !!item.isDone && !isUnlocked(item, book);
  const advancedLabel = showAdvanced ? "Fewer tools" : "More tools";

  return (
    <>
      <div className="flex gap-2 border-b border-white/10 p-2 md:hidden">
        <Select value={activeId} onValueChange={onSelect}>
          <SelectTrigger aria-label="Choose a tool" className="flex-1"><SelectValue /></SelectTrigger>
          <SelectContent className="z-[110]">
            {groups.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel>{group.label}</SelectLabel>
                {group.items.map((item) => (
                  <SelectItem key={item.id} value={item.id} disabled={locked(item)}>{item.label}</SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <button onClick={onToggleAdvanced} aria-label={advancedLabel} aria-pressed={showAdvanced}
          className={cn("rounded-md border border-white/10 px-3", showAdvanced ? "text-amber-300" : "text-white/50")}>
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Book tools" className="hidden w-56 shrink-0 flex-col gap-5 overflow-y-auto border-r border-white/10 bg-slate-950/40 p-3 md:flex">
        <div className="px-3 pt-1">
          <p className="text-xs text-white/40">{done} of {steps.length} steps done</p>
          <div className="mt-2 h-px bg-white/10">
            <div className="h-px bg-amber-400" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
        </div>
        {groups.map((group) => (
          <div key={group.label}>
            <h2 className="mb-1 px-3 font-serif text-sm text-white/40">{group.label}</h2>
            {group.items.map((item) => (
              <button key={item.id} onClick={() => onSelect(item.id)} disabled={locked(item)}
                aria-current={activeId === item.id ? "page" : undefined}
                className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm",
                  activeId === item.id ? "bg-amber-500/15 text-amber-300" : "text-white/70 hover:bg-white/5 hover:text-white",
                  "disabled:cursor-not-allowed disabled:text-white/25")}>
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {locked(item) ? <Lock className="h-3 w-3" aria-label="Locked" />
                  : item.isDone?.(book) && <Check className="h-3.5 w-3.5 text-emerald-400/70" aria-label="Done" />}
              </button>
            ))}
          </div>
        ))}
        <button onClick={onToggleAdvanced} className="mt-auto flex items-center gap-2 px-3 py-2 text-xs text-white/40 hover:text-white">
          <SlidersHorizontal className="h-3.5 w-3.5" />{advancedLabel}
        </button>
      </nav>
    </>
  );
}