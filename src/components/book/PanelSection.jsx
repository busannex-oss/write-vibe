import React from "react";
import { ChevronDown } from "lucide-react";

// Collapsible group inside the writing tools panel. Content stays mounted when closed.
export default function PanelSection({ title, defaultOpen = false, children }) {
  return (
    <details open={defaultOpen} className="group border-b border-white/10 py-2">
      <summary className="flex cursor-pointer list-none items-center justify-between py-2 font-serif text-base text-white/70 hover:text-white">
        {title}
        <ChevronDown className="h-4 w-4 -rotate-90 transition-transform group-open:rotate-0" />
      </summary>
      <div className="space-y-3 pb-2 pt-1">{children}</div>
    </details>
  );
}