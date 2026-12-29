import React from "react";
import { ChevronLeft, ChevronRight, Loader2, PanelRightClose, PanelRightOpen, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sanitizeText } from "@/utils/sanitizeText";

// The quiet writing surface: chapter title, text, and nothing else.
export default function ChapterPage({
  chapter, draft, index, total, onNavigate, onChange, onSave, saving, canSave, writing, toolsOpen, onToggleTools,
}) {
  return (
    <div data-writing-surface className="mx-auto flex w-full min-w-0 max-w-3xl flex-1 flex-col px-4 py-5 md:px-8">
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" aria-label="Previous chapter" disabled={index === 0} onClick={() => onNavigate(index - 1)}>
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Next chapter" disabled={index >= total - 1} onClick={() => onNavigate(index + 1)}>
          <ChevronRight />
        </Button>
        <span className="ml-auto flex items-center gap-2 text-xs text-white/35">
          {writing && <><Loader2 className="h-3.5 w-3.5 animate-spin" />Writing...</>}
          {(draft?.word_count || 0).toLocaleString()} words
        </span>
        <Button variant="ghost" size="sm" onClick={onSave} disabled={!canSave || saving}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}Save
        </Button>
        <Button variant="ghost" size="sm" onClick={onToggleTools} aria-expanded={toolsOpen}>
          {toolsOpen ? <PanelRightClose /> : <PanelRightOpen />}Tools
        </Button>
      </div>

      <h2 className="mt-6 text-center font-serif text-2xl text-white">
        <span className="block text-xs uppercase tracking-widest text-white/35">Chapter {chapter.chapter_number}</span>
        {chapter.chapter_title}
      </h2>

      <Textarea aria-label="Chapter content" value={sanitizeText(draft?.content) || ""} onChange={(e) => onChange(e.target.value)}
        placeholder="Start writing, or open Tools to draft this chapter."
        className="mt-6 h-[calc(100vh-16rem)] min-h-[24rem] resize-none !border-0 !bg-transparent px-0 !text-white/85 placeholder:text-white/30 font-serif !text-lg !leading-8 shadow-none focus-visible:ring-0" />
    </div>
  );
}