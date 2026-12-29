import {
  Edit3, FileText, AlignLeft, BookOpen, Image, Sparkles, RefreshCw, Volume2,
  Video, Globe, BookMarked, Download, Users, ShieldCheck, Search,
} from "lucide-react";

export const STAGES = [
  { id: "write",   label: "Write",   steps: ["title", "outline", "manuscript", "summary"] },
  { id: "design",  label: "Design",  steps: ["cover", "logo"] },
  { id: "publish", label: "Publish", steps: ["format", "audiobook"] },
  { id: "market",  label: "Market",  steps: ["video", "website", "marketing"] },
];

const STEP_DETAILS = {
  title: { label: "Title & Characters", icon: Edit3, description: "Name your book and define the people who drive your story",
    isDone: (b) => !!b?.title && b.title !== "Untitled Book" },
  outline: { label: "Outline", icon: FileText, description: "Build your chapter-by-chapter roadmap",
    isDone: (b) => (b?.table_of_contents?.length || 0) > 0 },
  manuscript: { label: "Manuscript", icon: BookOpen, description: "Write your book, chapter by chapter",
    isDone: (b) => (b?.manuscript_chapters?.length || 0) > 0 },
  summary: { label: "Summary", icon: AlignLeft, description: "Write your back cover and marketing copy",
    isDone: (b) => !!b?.book_summary },
  cover: { label: "Cover Design", icon: Image, description: "Design your front and back cover",
    isDone: (b) => !!b?.front_cover_url },
  logo: { label: "Book Logo", icon: Sparkles, description: "Generate or upload your book logo", optional: true,
    isDone: (b) => !!b?.front_cover_url },
  format: { label: "Format & Export", icon: RefreshCw, description: "Format your manuscript for KDP and ACX",
    isDone: (b) => !!b?.formatted_manuscript },
  audiobook: { label: "Audiobook", icon: Volume2, description: "Produce your audiobook with AI narration", optional: true,
    isDone: (b) => !!b?.audiobook_url },
  video: { label: "Promo Video", icon: Video, description: "Create a cinematic promotional video", optional: true,
    isDone: (b) => !!b?.video_commercial_url },
  website: { label: "Book Website", icon: Globe, description: "Launch your author website",
    isDone: (b) => !!b?.website_config?.status },
  marketing: { label: "Marketing", icon: BookMarked, description: "Plan your launch and run campaigns", optional: true,
    isDone: (b) => ["marketing", "published"].includes(b?.status) },
};

export const STEPS = STAGES.flatMap((stage) =>
  stage.steps.map((id) => ({ id, ...STEP_DETAILS[id], stage: stage.label }))
);

// Supporting tools, listed under the group they belong to. "advanced" ones are hidden by default.
export const UTILITY_TOOLS = [
  { id: "viewer", label: "Read", icon: Download, stage: "Write" },
  { id: "images", label: "Image Library", icon: Image, stage: "Design" },
  { id: "seo",    label: "SEO", icon: Search, stage: "Market", advanced: true },
  { id: "team",   label: "Team", icon: Users, stage: "Collaborate", advanced: true },
  { id: "agents", label: "Agent Access", icon: ShieldCheck, stage: "Collaborate", advanced: true },
];

const WRITTEN = ["title", "outline", "manuscript"];
const REQUIRES = {
  outline: ["title"],
  manuscript: ["title", "outline"],
  summary: WRITTEN,
  cover: WRITTEN,
  format: [...WRITTEN, "cover"],
  website: [...WRITTEN, "cover", "format", "summary"],
};

export const isUnlocked = (step, book) =>
  step.isDone(book) || (REQUIRES[step.id] || []).every((id) => STEP_DETAILS[id].isDone(book));