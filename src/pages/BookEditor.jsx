import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2, ExternalLink, BarChart2, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import "@/styles/BookEditor.desktop.css";
import "@/styles/BookEditor.tablet.css";
import "@/styles/BookEditor.mobile.css";

import TitleGenerator from "@/components/book/TitleGenerator.jsx";
import UnifiedOutlineGenerator from "@/components/book/UnifiedOutlineGenerator.jsx";
import SummaryGenerator from "@/components/book/SummaryGenerator.jsx";
import ManuscriptWriter from "@/components/book/ManuscriptWriter.jsx";
import ManuscriptFormatter from "@/components/book/ManuscriptFormatter.jsx";
import ManuscriptViewer from "@/components/book/ManuscriptViewer.jsx";
import CoverDesigner from "@/components/book/CoverDesigner.jsx";
import VideoCommercial from "@/components/book/VideoCommercial.jsx";
import AudiobookGenerator from "@/components/book/AudiobookGenerator.jsx";
import WebsiteBuilder from "@/components/book/WebsiteBuilder.jsx";
import EnhancedCharacterCreator from "@/components/book/EnhancedCharacterCreator.jsx";
import MarketingCampaignGenerator from "@/components/book/MarketingCampaignGenerator.jsx";
import MarketingLaunchPlan from "@/components/book/MarketingLaunchPlan.jsx";
import MarketingPlanModule from "@/components/book/MarketingPlanModule";
import CollaborationPanel from "@/components/book/CollaborationPanel.jsx";
import SEOMetadataEditor from "@/components/book/SEOMetadataEditor.jsx";
import AgentAccessPanel from "@/components/book/AgentAccessPanel.jsx";
import BookLogoGenerator from "@/components/book/BookLogoGenerator.jsx";
import BookStatusScheduler from "@/components/book/BookStatusScheduler.jsx";
import BookImageLibrary from "@/components/book/BookImageLibrary";

// ─────────────────────────────────────────────────────────────────────────────
import EditorNav from "@/components/book/EditorNav";
import StepFooter from "@/components/book/StepFooter";
import { STAGES, STEPS, UTILITY_TOOLS } from "@/components/book/editorSteps";

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────
export default function BookEditor() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const bookId = urlParams.get("id");

  const [activeTab, setActiveTab] = useState("title");
  const [user, setUser] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(() => localStorage.getItem("bookEditorAdvanced") === "1");
  const toggleAdvanced = () => {
    const next = !showAdvanced;
    setShowAdvanced(next);
    localStorage.setItem("bookEditorAdvanced", next ? "1" : "0");
  };
  // The open tool stays listed even after advanced tools are hidden, so its tab doesn't vanish
  const visibleSteps = STEPS.filter(s => showAdvanced || !s.optional || s.id === activeTab);
  const visibleTools = UTILITY_TOOLS.filter(t => showAdvanced || !t.advanced || t.id === activeTab);

  // Load current user
  useEffect(() => {
    base44.auth.me().then(u => setUser(u)).catch(() => setUser(null));
  }, []);

  // No book selected — go back to the books list instead of showing "not found"
  useEffect(() => {
    if (!bookId) navigate(createPageUrl("Books"), { replace: true });
  }, [bookId]);

  const { data: bookRaw, isLoading } = useQuery({
    queryKey: ['book', bookId],
    queryFn: async () => {
      if (!bookId) return null;
      try {
        const results = await base44.entities.Book.filter({ id: bookId });
        return results[0] || null;
      } catch { return null; }
    },
    enabled: !!bookId
  });

  const book = Array.isArray(bookRaw) ? bookRaw[0] : bookRaw;

  const updateBookMutation = useMutation({
    mutationFn: (data) => base44.entities.Book.update(bookId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['book', bookId] })
  });

  const handleUpdate = async (data) => {
    await updateBookMutation.mutateAsync(data);
  };

  const currentStepDef = STEPS.find(s => s.id === activeTab) || null;

  if (isLoading) return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
    </div>
  );

  if ((!book || !book.id) && !isLoading) return (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-white mb-2">Book not found</h2>
      <p className="text-white/40 mb-5">This book may have been deleted or you don't have access.</p>
      <Button onClick={() => navigate(createPageUrl("Books"))}
        className="bg-gradient-to-r from-amber-500 to-orange-500 text-black border-0 font-semibold">
        Back to Books
      </Button>
    </div>
  );

  return (
    <div className="book-editor-container">

      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <div className="book-editor-topbar">
        <div className="book-editor-topbar-left">
          <button onClick={() => navigate(createPageUrl("Books"))}
            className="book-editor-topbar-back">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="book-editor-topbar-title">{book.title || "Untitled Book"}</h1>
          {book.category && (
            <Badge className="book-editor-hidden-mobile bg-white/8 text-white/40 border-0 text-xs shrink-0">{book.category}</Badge>
          )}
        </div>

        {/* Header actions */}
        <div className="book-editor-topbar-right">
          <button onClick={() => navigate(`/BookHealthCheck?id=${bookId}`)}
            className="book-editor-topbar-action !w-auto gap-1.5 px-2 md:px-3 text-xs"
            title="Health Check">
            <BarChart2 className="w-4 h-4" />
            <span className="hidden md:inline">Health check</span>
          </button>
          <button onClick={() => navigate(`/DistributionDashboard?id=${bookId}`)}
            className="book-editor-topbar-action !w-auto gap-1.5 px-2 md:px-3 text-xs"
            title="Distribute">
            <Package className="w-4 h-4" />
            <span className="hidden md:inline">Distribute</span>
          </button>
          <button onClick={() => navigate(`/BookWebsite?id=${bookId}`)}
            className="book-editor-topbar-action !w-auto gap-1.5 px-2 md:px-3 text-xs"
            title="View Site">
            <ExternalLink className="w-4 h-4" />
            <span className="hidden md:inline">View site</span>
          </button>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="book-editor-body md:!flex-row">

        <EditorNav steps={visibleSteps} tools={visibleTools} book={book} activeId={activeTab}
          onSelect={setActiveTab} showAdvanced={showAdvanced} onToggleAdvanced={toggleAdvanced} />

        {/* ── Main content ─────────────────────────────────────────────────── */}
        <main className="book-editor-main">
          <div className={`book-editor-main-content ${["cover", "logo", "website", "viewer", "marketing", "images"].includes(activeTab) ? "wide" : ""} ${activeTab === "manuscript" ? "!max-w-none !p-0" : ""}`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {currentStepDef && activeTab !== "manuscript" && (
                  <header className="mb-8">
                    <h2 className="font-serif text-3xl text-white">{currentStepDef.label}</h2>
                    <p className="mt-1 text-sm text-white/45">{currentStepDef.description}</p>
                  </header>
                )}

                {/* Step content */}
                {activeTab === "title" && (
                  <div className="space-y-8">
                    <TitleGenerator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />
                    <EnhancedCharacterCreator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />
                  </div>
                )}
                {activeTab === "outline"    && <UnifiedOutlineGenerator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "summary"    && <SummaryGenerator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "manuscript" && <ManuscriptWriter book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "cover"      && <CoverDesigner book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "logo"       && user && <BookLogoGenerator book={book} user={user} onUpdate={handleUpdate} />}
                {activeTab === "format"     && <ManuscriptFormatter book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "audiobook"  && <AudiobookGenerator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "video"      && <VideoCommercial book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "website"    && <WebsiteBuilder book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}

                {/* Utility tabs */}
                {activeTab === "images" && <BookImageLibrary key={book.id} book={book} stages={STAGES} />}
                {activeTab === "seo"       && <SEOMetadataEditor book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />}
                {activeTab === "viewer"    && <ManuscriptViewer book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} authorName={user?.full_name || ""} />}
                {activeTab === "marketing" && (
                  <div className="space-y-6">
                    <BookStatusScheduler book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />
                    <MarketingPlanModule book={book} />
                    <MarketingLaunchPlan book={book} />
                    <MarketingCampaignGenerator book={book} onUpdate={handleUpdate} isUpdating={updateBookMutation.isPending} />
                  </div>
                )}
                {activeTab === "team"      && <CollaborationPanel book={book} />}
                {activeTab === "agents"    && <AgentAccessPanel book={book} />}

                {/* Next / prev footer — only for main pipeline steps */}
                {currentStepDef && activeTab !== "manuscript" && (
                  <StepFooter steps={visibleSteps} currentStepId={activeTab} book={book} onNavigate={setActiveTab} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

      </div>
    </div>
  );
}