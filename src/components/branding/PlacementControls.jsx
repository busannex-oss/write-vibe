import React from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import BrandLockup from "@/components/branding/BrandLockup";
import { LOGO_ALIGNMENTS, LOGO_MODES, placementSettings } from "@/lib/logoDisplay";

function Choices({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 text-xs text-white/50">{label}</span>
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          variant={value === option.value ? "default" : "outline"}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

export default function PlacementControls({ placement, display, logo, name, onChange }) {
  const settings = placementSettings(display, placement.key);
  const set = (changes) => onChange(placement.key, { ...settings, ...changes });

  return (
    <div className="space-y-3 rounded-xl border border-white/10 p-4">
      <p className="text-sm font-medium text-white">{placement.label}</p>
      <div className="min-h-16 flex items-center rounded-lg bg-slate-950 px-3 py-2">
        <div className="flex w-full">
          <BrandLockup placement={placement.key} display={display} logo={logo} name={name} nameClassName="font-bold" />
          {settings.mode === "hidden" && <span className="text-xs text-white/40">Hidden</span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-20 text-xs text-white/50">Size</span>
        <Slider
          aria-label={`${placement.label} logo size`}
          className="flex-1"
          min={24}
          max={placement.max}
          step={2}
          value={[settings.size]}
          onValueChange={([size]) => set({ size })}
        />
        <span className="w-12 text-right text-xs text-white/50">{settings.size}px</span>
      </div>
      <Choices label="Alignment" options={LOGO_ALIGNMENTS} value={settings.align} onChange={(align) => set({ align })} />
      <Choices label="Show" options={LOGO_MODES} value={settings.mode} onChange={(mode) => set({ mode })} />
    </div>
  );
}