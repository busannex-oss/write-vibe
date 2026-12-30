import React from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

export function Group({ title, open, children }) {
  return (
    <details open={open} className="rounded-lg border border-white/10 bg-white/5">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-white">{title}</summary>
      <div className="space-y-4 px-3 pb-3 pt-1">{children}</div>
    </details>
  );
}

export function Range({ label, value, min, max, unit = "", onChange }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs text-white/60"><span>{label}</span><span>{value}{unit}</span></div>
      <Slider aria-label={label} value={[value]} min={min} max={max} step={1} onValueChange={(v) => onChange(v[0])} />
    </div>
  );
}

export function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 text-xs text-white/70">
      {label}<Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export function ColorField({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 text-xs text-white/70">
      {label}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-white/20" />
    </label>
  );
}

export function SelectField({ label, value, options, onChange }) {
  return (
    <label className="block space-y-1 text-xs text-white/70">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="block w-full rounded-md border px-2 py-2 text-sm">
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}