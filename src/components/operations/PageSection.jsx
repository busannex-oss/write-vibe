import React from 'react';
import { ChevronDown } from 'lucide-react';

// Native disclosure: content stays mounted when closed, so chats and searches keep their state.
export default function PageSection({ icon: Icon, title, description, defaultOpen = false, children }) {
  return (
    <details open={defaultOpen || undefined} className="group/section rounded-xl border border-white/10 bg-slate-900/60">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Icon className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-white">{title}</h2>
          <p className="text-xs text-white/40">{description}</p>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-white/40 group-open/section:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-4 border-t border-white/10 p-4">{children}</div>
    </details>
  );
}