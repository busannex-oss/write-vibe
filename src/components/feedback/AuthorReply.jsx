import React from "react";

// The author's reply, shown under a reader's comment or review.
export default function AuthorReply({ item }) {
  if (!item.author_reply) return null;
  return (
    <div className="mt-2 border-l-2 border-amber-500/50 pl-3">
      <p className="text-xs font-medium text-amber-400">{item.author_reply_name || "Author"} replied</p>
      <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-white/65">{item.author_reply}</p>
    </div>
  );
}