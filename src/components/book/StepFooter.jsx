import React from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function StepFooter({ steps, currentStepId, book, onNavigate }) {
  const idx = steps.findIndex((s) => s.id === currentStepId);
  if (idx < 0) return null;

  const current = steps[idx];
  const isDone = current.isDone(book);
  const previous = steps[idx - 1];
  const next = steps[idx + 1];

  return (
    <div className="mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
      <div>
        {previous && (
          <Button variant="ghost" onClick={() => onNavigate(previous.id)} className="gap-1.5 px-3 text-white/40">
            <ArrowLeft className="h-3.5 w-3.5" />{previous.label}
          </Button>
        )}
      </div>
      {next ? (
        <Button onClick={() => onNavigate(next.id)} disabled={!isDone && !current.optional}
          title={!isDone && !current.optional ? "Complete this step to continue" : undefined}
          className="gap-2 bg-amber-500 text-slate-950 hover:bg-amber-400">
          {next.label}<ArrowRight className="h-3.5 w-3.5" />
        </Button>
      ) : isDone && (
        <p className="flex items-center gap-2 text-sm text-emerald-400"><Check className="h-4 w-4" />Production complete!</p>
      )}
    </div>
  );
}