import React from "react";
import { Input } from "@/components/ui/input";
import { DEFAULT_WEIGHTS, WEIGHT_LABELS } from "@/lib/paymentScoring";

export default function ScoreWeights({ weights, onChange }) {
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  const total = Object.values(w).reduce((s, v) => s + v, 0);
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white">Scoring weights</h3>
        <span className="text-xs text-white/50">Total {total}% (scores are normalised)</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {Object.keys(DEFAULT_WEIGHTS).map((k) => (
          <label key={k} className="text-xs text-white/60 space-y-1">
            <span className="block">{WEIGHT_LABELS[k]}</span>
            <Input type="number" min="0" max="100" defaultValue={w[k]} key={w[k]}
              onBlur={(e) => Number(e.target.value) !== w[k] && onChange({ ...w, [k]: Math.max(0, Number(e.target.value) || 0) })} />
          </label>
        ))}
      </div>
    </div>
  );
}