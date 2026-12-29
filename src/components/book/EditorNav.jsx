import React, { useState } from "react";
import { PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import ToolGroup from "@/components/book/ToolGroup";
import { isUnlocked } from "@/components/book/editorSteps";

const GROUPS = ["Write", "Design", "Publish", "Market", "Collaborate"];
const STORAGE_KEY = "bookEditorPanel";
const isWide = () => window.matchMedia("(min-width: 768px)").matches;

// Collapsible tool panel: a slim rail when closed, so the writing area gets the room.
export default function EditorNav({ steps, tools, book, activeId, onSelect, showAdvanced, onToggleAdvanced }) {
  const [open, setOpen] = useState(() => isWide() && localStorage.getItem(STORAGE_KEY) !== "closed");
  const [openGroups, setOpenGroups] = useState({});
  const groups = GROUPS.map((label) => ({
    label,
    items: [...steps, ...tools].filter((item) => item.stage === label),
  })).filter((group) => group.items.length);
  const activeGroup = groups.find((g) => g.items.some((item) => item.id === activeId));
  const activeItem = activeGroup?.items.find((item) => item.id === activeId);
  const done = steps.filter((s) => s.isDone(book)).length;

  const togglePanel = () => {
    if (isWide()) localStorage.setItem(STORAGE_KEY, open ? "closed" : "open");
    setOpen(!open);
  };
  const select = (id) => {
    onSelect(id);
    if (!isWide()) setOpen(false);
  };

  return (
    <nav aria-label="Book tools"
      className={cn("flex shrink-0 flex-col border-b border-white/10 bg-slate-950/40 md:border-b-0 md:border-r",
        open ? "max-h-[60vh] md:max-h-none md:w-56" : "md:w-14")}>
      <button onClick={togglePanel} aria-expanded={open} title={open ? "Hide tools" : "Show tools"}
        className="flex shrink-0 items-center gap-2 p-4 text-sm text-white/50 hover:text-white">
        {open ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
        <span className={cn(!open && "md:hidden")}>{open ? "Hide tools" : activeItem?.label || "Tools"}</span>
      </button>

      {open ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-3">
          {groups.map((group) => {
            const groupOpen = openGroups[group.label] ?? group === activeGroup;
            return (
              <ToolGroup key={group.label} group={group} book={book} activeId={activeId} open={groupOpen} onSelect={select}
                onToggle={() => setOpenGroups({ ...openGroups, [group.label]: !groupOpen })} />
            );
          })}
          <div className="mt-auto space-y-2 px-3 pt-3 text-xs text-white/40">
            <p>{done} of {steps.length} steps done</p>
            <button onClick={onToggleAdvanced} className="flex items-center gap-2 hover:text-white">
              <SlidersHorizontal className="h-3.5 w-3.5" />{showAdvanced ? "Fewer tools" : "More tools"}
            </button>
          </div>
        </div>
      ) : (
        // Closed: keep the current stage's tools one click away
        <div className="hidden flex-col items-center gap-1 md:flex">
          {activeGroup?.items.map((item) => (
            <button key={item.id} onClick={() => onSelect(item.id)} title={item.label} aria-label={item.label}
              disabled={!!item.isDone && !isUnlocked(item, book)}
              className={cn("rounded-lg p-2.5 disabled:text-white/20",
                activeId === item.id ? "bg-amber-500/15 text-amber-300" : "text-white/50 hover:bg-white/5 hover:text-white")}>
              <item.icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}