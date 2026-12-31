import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { LOGO_ALIGNMENTS, LOGO_PLACEMENTS, placementSettings } from "@/lib/logoDisplay";

// The logo and site name, laid out according to the saved settings for one location.
export default function BrandLockup({ placement, display, logo, name, tagline, nameClassName, boxClassName }) {
  const { size, align, mode } = placementSettings(display, placement);
  if (mode === "hidden") return null;

  const { stretch } = LOGO_PLACEMENTS.find((p) => p.key === placement);
  const alignment = LOGO_ALIGNMENTS.find((a) => a.value === align);
  const box = cn("shrink-0 overflow-hidden flex items-center justify-center", size > 32 ? "rounded-xl" : "rounded-lg");

  return (
    <div className={cn("flex items-center gap-3 min-w-0", align !== "left" && [stretch, alignment.className])}>
      {mode !== "name" && (logo ? (
        <div className={cn(box, boxClassName)} style={{ width: size, height: size }}>
          <img src={logo} alt={name} className="w-full h-full object-contain" />
        </div>
      ) : (
        <div className={cn(box, "bg-gradient-to-br from-amber-400 to-orange-500")} style={{ width: size, height: size }}>
          <Sparkles className="w-1/2 h-1/2 text-white" />
        </div>
      ))}
      {mode !== "logo" && (
        <div>
          <span className={cn("block text-white", nameClassName)}>{name}</span>
          {tagline && <span className="block text-xs text-white/40">{tagline}</span>}
        </div>
      )}
    </div>
  );
}