import React, { useState, useRef } from "react";
import { ai } from "@/lib/ai";
import { BookOpen } from "lucide-react";
import AIFeedbackSidebar from "./AIFeedbackSidebar";
import ChapterPage from "./ChapterPage";
import WritingToolsPanel from "./WritingToolsPanel";

export default function ManuscriptWriter({ book, onUpdate, isUpdating }) {
  const [manuscript, setManuscript] = useState(book.manuscript_chapters || []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [toolsOpen, setToolsOpen] = useState(() => localStorage.getItem("bookWritingTools") === "open");
  const [generatingChapter, setGeneratingChapter] = useState(null);
  const [generatingImage, setGeneratingImage] = useState(null);
  const [coAuthorMode, setCoAuthorMode] = useState(false);
  const [coAuthorPrompt, setCoAuthorPrompt] = useState("");
  const [chapterVersions, setChapterVersions] = useState(book.chapter_versions || {});
  const chapterVersionsRef = useRef(book.chapter_versions || {});
  const [feedbackChapterIndex, setFeedbackChapterIndex] = useState(null);

  const chapters = book.industry_outline || book.detailed_outline || book.table_of_contents || [];

  const generateChapter = async (chapterIndex) => {
    setGeneratingChapter(chapterIndex);
    try {
      const chapter = chapters[chapterIndex];
      const existingChapter = manuscript[chapterIndex];

      const prompt = coAuthorMode && coAuthorPrompt ?
      `Continue or revise this chapter based on the author's notes: "${coAuthorPrompt}"

Existing content:
${existingChapter?.content || 'No existing content'}

Chapter ${chapter.chapter_number}: ${chapter.chapter_title}
${chapter.summary || chapter.scene_breakdown || ''}

Write engaging, literary prose that matches the book's style and genre.` :
      `Write Chapter ${chapter.chapter_number}: ${chapter.chapter_title}

Book: ${book.title}
Genre: ${book.category}
Characters: ${JSON.stringify(book.characters?.slice(0, 3).map((c) => c.name))}

Chapter Details:
${chapter.summary || ''}
${chapter.scene_breakdown || ''}
${chapter.narrative_arc || ''}
Key Events: ${chapter.key_events?.join(', ') || 'None specified'}

Write 2000-3000 words of engaging, well-paced prose. Include dialogue, vivid descriptions, and character development.`;

      const response = await ai.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            content: { type: "string" }
          }
        }
      });

      patchChapter(chapterIndex, {
        content: response.content,
        word_count: response.content.split(/\s+/).length,
        status: existingChapter?.status || "drafting",
        images: existingChapter?.images || []
      });
      setCoAuthorPrompt("");
      // Snapshot every agent-generated draft so it can be browsed/compared/restored later
      saveChapterVersion({
        chapter_number: chapter.chapter_number,
        chapter_title: chapter.chapter_title,
        content: response.content,
        word_count: response.content.split(/\s+/).length,
        saved_at: new Date().toISOString(),
        note: coAuthorMode && coAuthorPrompt ? `Agent revision: ${coAuthorPrompt.substring(0, 80)}` : "Agent draft",
        source: "agent"
      });
    } catch (error) {
      console.error("Error generating chapter:", error);
    }
    setGeneratingChapter(null);
  };

  const generateChapterImage = async (chapterIndex) => {
    setGeneratingImage(chapterIndex);
    try {
      const chapter = manuscript[chapterIndex];
      const bookChapter = chapters[chapterIndex];

      // Use book cover and character images as reference for consistent quality and style
      const referenceImages = [
        book.front_cover_url,
        ...(book.characters?.map((c) => c.image_url).filter(Boolean) || [])
      ].filter(Boolean);

      const { url } = await ai.GenerateImage({
        prompt: `Professional book illustration for Chapter ${chapter.chapter_number}: ${chapter.chapter_title}

Book: "${book.title}"
Genre: ${book.category}
Chapter Summary: ${bookChapter.summary || bookChapter.scene_breakdown || chapter.content?.substring(0, 300)}

CRITICAL - Visual Consistency:
- Match the exact artistic style, color palette, and quality of the book cover
- Maintain consistent character appearances and visual motifs
- Use the same level of detail and professional polish as the cover art
- ${book.category} genre aesthetics

Create ONE compelling, publication-quality illustration that captures the key moment of this chapter.
High quality, professional book illustration, suitable for print publication.`,
        existing_image_urls: referenceImages.slice(0, 3)
      });

      patchChapter(chapterIndex, { images: [url] }); // One image per chapter
    } catch (error) {
      console.error("Error generating chapter image:", error);
    }
    setGeneratingImage(null);
  };

  // Updates from the latest state, so one change never overwrites another still in progress
  const patchChapter = (chapterIndex, patch) => {
    setManuscript((current) => {
      const next = [...current];
      next[chapterIndex] = {
        chapter_number: chapters[chapterIndex].chapter_number,
        chapter_title: chapters[chapterIndex].chapter_title,
        ...next[chapterIndex],
        ...patch
      };
      return next;
    });
  };

  const updateChapterContent = (chapterIndex, content) =>
    patchChapter(chapterIndex, { content, word_count: content.split(/\s+/).length });

  // Filter out any undefined/null holes and ensure each item is a valid object
  const cleanChapters = (list) => list
    .filter(ch => ch && typeof ch === 'object' && ch.chapter_number !== undefined)
    .map(ch => ({
      chapter_number: ch.chapter_number || 0,
      chapter_title: ch.chapter_title || '',
      content: ch.content || '',
      word_count: ch.word_count || 0,
      status: ch.status || 'drafting',
      images: Array.isArray(ch.images) ? ch.images : []
    }));

  const saveManuscript = () => {
    onUpdate({ manuscript_chapters: cleanChapters(manuscript) }, true);
  };

  const setChapterStatus = (chapterIndex, status) => {
    const newManuscript = [...manuscript];
    newManuscript[chapterIndex] = { ...newManuscript[chapterIndex], status };
    setManuscript(newManuscript);
    onUpdate({ manuscript_chapters: cleanChapters(newManuscript) }, true);
  };

  const saveChapterVersion = async (versionData) => {
    const chapterKey = `chapter_${versionData.chapter_number}`;
    const latest = chapterVersionsRef.current;
    const updatedVersions = {
      ...latest,
      [chapterKey]: [...(latest[chapterKey] || []), versionData]
    };

    chapterVersionsRef.current = updatedVersions;
    setChapterVersions(updatedVersions);
    onUpdate({ chapter_versions: updatedVersions }, false);
  };

  const restoreChapterVersion = (chapterIndex, version) => {
    const newManuscript = [...manuscript];
    newManuscript[chapterIndex] = {
      chapter_number: version.chapter_number,
      chapter_title: version.chapter_title,
      content: version.content,
      word_count: version.word_count,
      status: newManuscript[chapterIndex]?.status || "drafting",
      images: newManuscript[chapterIndex]?.images || []
    };
    setManuscript(newManuscript);

    // Persist the restored chapter so the rollback survives a reload
    onUpdate({ manuscript_chapters: cleanChapters(newManuscript) }, true);
  };

  const generateAllChapters = async () => {
    for (let i = 0; i < chapters.length; i++) {
      if (!manuscript[i]?.content) {
        await generateChapter(i);
      }
    }
  };

  const totalWords = manuscript.reduce((sum, ch) => sum + (ch?.word_count || 0), 0);

  const statusCounts = manuscript.reduce((acc, ch) => {
    if (ch?.content) {
      const s = ch.status || "drafting";
      acc[s] = (acc[s] || 0) + 1;
    }
    return acc;
  }, {});

  const feedbackChapter = feedbackChapterIndex !== null ? manuscript[feedbackChapterIndex] : null;

  const toggleTools = () => {
    localStorage.setItem("bookWritingTools", toolsOpen ? "closed" : "open");
    setToolsOpen(!toolsOpen);
  };

  if (chapters.length === 0) return (
    <div className="px-4 py-24 text-center">
      <BookOpen className="w-12 h-12 text-white/20 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-white mb-2">No chapters yet</h3>
      <p className="text-white/50">Create a table of contents or outline first</p>
    </div>
  );

  return (
    <div className="flex flex-col-reverse md:flex-row">
      <ChapterPage
        chapter={chapters[activeIndex]} draft={manuscript[activeIndex]} index={activeIndex} total={chapters.length}
        onNavigate={setActiveIndex} onChange={(content) => updateChapterContent(activeIndex, content)}
        onSave={saveManuscript} saving={isUpdating} canSave={manuscript.length > 0}
        writing={generatingChapter !== null} toolsOpen={toolsOpen} onToggleTools={toggleTools}
      />
      <WritingToolsPanel
        open={toolsOpen} book={book} chapters={chapters} manuscript={manuscript}
        activeIndex={activeIndex} onSelectChapter={setActiveIndex}
        generatingChapter={generatingChapter} generatingImage={generatingImage}
        onGenerate={generateChapter} onGenerateAll={generateAllChapters} onGenerateImage={generateChapterImage}
        onFeedback={setFeedbackChapterIndex} onStatus={setChapterStatus}
        coAuthorMode={coAuthorMode} onToggleCoAuthor={() => setCoAuthorMode(!coAuthorMode)}
        coAuthorPrompt={coAuthorPrompt} onCoAuthorPrompt={setCoAuthorPrompt}
        versions={chapterVersions} onSaveVersion={saveChapterVersion} onRestore={restoreChapterVersion}
        onContentChange={updateChapterContent}
      />
      {feedbackChapter && (
        <div className="fixed inset-y-0 right-0 z-[105] flex items-stretch">
          <AIFeedbackSidebar chapter={feedbackChapter} book={book} onClose={() => setFeedbackChapterIndex(null)} />
        </div>
      )}
    </div>);

}