import React from "react";
import { Check, Image as ImageIcon, Loader2, RefreshCw, Sparkles, Users, Wand2, Zap, BarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import PanelSection from "./PanelSection";
import AIEditorPanel from "./AIEditorPanel";
import ManuscriptAnalytics from "./ManuscriptAnalytics";
import ChapterVersionHistory from "./ChapterVersionHistory";
import ChapterAgentProgress from "./ChapterAgentProgress";
import ChapterComments from "./ChapterComments";
import ChapterStatusSelect from "./ChapterStatusSelect";

export default function WritingToolsPanel({
  open, book, chapters, manuscript, activeIndex, onSelectChapter,
  generatingChapter, generatingImage, onGenerate, onGenerateAll, onGenerateImage, onFeedback, onStatus,
  coAuthorMode, onToggleCoAuthor, coAuthorPrompt, onCoAuthorPrompt,
  versions, onSaveVersion, onRestore, onContentChange,
}) {
  const chapter = chapters[activeIndex];
  const draft = manuscript[activeIndex];
  const hasContent = !!draft?.content;
  const writing = generatingChapter === activeIndex;
  const totalWords = manuscript.reduce((sum, ch) => sum + (ch?.word_count || 0), 0);
  const written = manuscript.filter((ch) => ch?.content).length;

  return (
    <aside aria-label="Writing tools"
      className={cn("shrink-0 border-b border-white/10 bg-slate-950/40 px-4 py-2 md:w-80 md:self-start md:border-b-0 md:border-l",
        "md:sticky md:top-0 md:max-h-[calc(100vh-3.5rem)] md:overflow-y-auto", !open && "hidden")}>
      <PanelSection title="Chapters" defaultOpen>
        <div className="max-h-52 overflow-y-auto">
          {chapters.map((ch, i) => (
            <button key={i} onClick={() => onSelectChapter(i)} aria-current={i === activeIndex ? "true" : undefined}
              className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm",
                i === activeIndex ? "bg-amber-500/15 text-amber-300" : "text-white/60 hover:bg-white/5 hover:text-white")}>
              <span className="w-5 shrink-0 text-xs opacity-60">{ch.chapter_number}</span>
              <span className="flex-1 truncate">{ch.chapter_title}</span>
              {manuscript[i]?.content && <Check className="h-3 w-3 shrink-0 text-emerald-400/70" />}
            </button>
          ))}
        </div>
      </PanelSection>

      <PanelSection title="Draft" defaultOpen>
        <Button onClick={() => onGenerate(activeIndex)} disabled={generatingChapter !== null}
          className="w-full bg-amber-500 text-slate-950 hover:bg-amber-400">
          {writing ? <Loader2 className="animate-spin" /> : hasContent ? <RefreshCw /> : <Wand2 />}
          {writing ? "Writing..." : hasContent ? "Rewrite chapter" : "Write chapter"}
        </Button>
        <Button variant="outline" className="w-full" onClick={onGenerateAll} disabled={generatingChapter !== null}>
          <Sparkles />Generate all chapters
        </Button>
        <Button variant="outline" aria-pressed={coAuthorMode} onClick={onToggleCoAuthor}
          className={cn("w-full", coAuthorMode && "border-amber-500/40 text-amber-300")}>
          <Users />{coAuthorMode ? "Co-author mode on" : "Co-author mode"}
        </Button>
        {coAuthorMode && (
          <Input value={coAuthorPrompt} onChange={(e) => onCoAuthorPrompt(e.target.value)}
            placeholder="Notes, e.g. add more dialogue" />
        )}
      </PanelSection>

      <PanelSection title="Revise">
        <div key={activeIndex} className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {hasContent && <ChapterStatusSelect status={draft.status} onChange={(s) => onStatus(activeIndex, s)} />}
            <ChapterVersionHistory chapterNumber={chapter.chapter_number} chapterTitle={chapter.chapter_title}
              currentContent={draft?.content} versions={versions[`chapter_${chapter.chapter_number}`] || []}
              onSaveVersion={onSaveVersion} onRestore={(v) => onRestore(activeIndex, v)} />
          </div>
          {hasContent && (
            <>
              <Button variant="outline" className="w-full" onClick={() => onFeedback(activeIndex)}><Zap />AI feedback</Button>
              <AIEditorPanel content={draft.content}
                onApplySuggestion={(original, suggested) => onContentChange(activeIndex, draft.content.replace(original, suggested))} />
            </>
          )}
        </div>
      </PanelSection>

      <PanelSection title="Comments">
        <ChapterComments key={activeIndex} book={book} chapterNumber={chapter.chapter_number}
          chapterTitle={chapter.chapter_title} chapterContent={draft?.content}
          onRevised={(content) => onContentChange(activeIndex, content)} />
      </PanelSection>

      <PanelSection title="Illustrations">
        <Button variant="outline" className="w-full" onClick={() => onGenerateImage(activeIndex)}
          disabled={!hasContent || generatingImage !== null}>
          {generatingImage === activeIndex ? <Loader2 className="animate-spin" /> : <ImageIcon />}Generate image
        </Button>
        {draft?.images?.map((img, i) => (
          <img key={i} src={img} alt={`Chapter ${chapter.chapter_number} illustration ${i + 1}`}
            className="w-full rounded-lg border border-white/10" />
        ))}
      </PanelSection>

      <PanelSection title="Progress">
        <p className="text-sm text-white/60">{totalWords.toLocaleString()} words · {written} of {chapters.length} chapters written</p>
        <ChapterAgentProgress key={activeIndex} chapter={{ ...draft, _index: activeIndex }} outlineEntry={chapter}
          book={book} isGenerating={writing} />
        {manuscript.length > 0 && (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full"><BarChart2 />Manuscript analytics</Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto">
              <DialogHeader><DialogTitle>Manuscript analytics</DialogTitle></DialogHeader>
              <ManuscriptAnalytics book={book} manuscript={manuscript} />
            </DialogContent>
          </Dialog>
        )}
      </PanelSection>
    </aside>
  );
}