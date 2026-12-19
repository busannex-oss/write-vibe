import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Pencil } from "lucide-react";
import { WEIGHT_LABELS, fromMinor } from "@/lib/paymentScoring";

const ELIG = {
  eligible: "bg-emerald-500/20 text-emerald-300", conditional: "bg-yellow-500/20 text-yellow-300",
  ineligible: "bg-red-500/20 text-red-300", unknown: "bg-white/10 text-white/60"
};
const label = (s) => String(s || "").replace(/_/g, " ");

export default function ProviderCard({ row, currency, recommended, onSelect, onExclude, onEdit }) {
  const p = row.provider;
  const money = (c) => (c == null ? "Unknown" : `${currency} ${fromMinor(c)}`);
  const best = Object.entries(row.inputs).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => WEIGHT_LABELS[k].toLowerCase());
  return (
    <div className={`rounded-2xl border p-5 space-y-3 ${row.excluded ? "border-white/5 opacity-60" : "border-white/10"} bg-white/5`}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold text-white">{p.name}</h3>
        {p.type && <Badge variant="outline" className="text-white/60 capitalize">{label(p.type)}</Badge>}
        <Badge className={`${ELIG[p.eligibility || "unknown"]} capitalize border-0`}>{p.eligibility || "unknown"}</Badge>
        <Badge variant="outline" className="text-white/60 capitalize">{label(p.status || "discovered")}</Badge>
        {row.excluded && <Badge className="bg-red-500/20 text-red-300 border-0">Excluded by owner</Badge>}
        {recommended && <Badge className="bg-amber-500/20 text-amber-300 border-0">Recommended</Badge>}
        <span className="ml-auto text-right">
          <span className="text-2xl font-bold text-white">{row.rankable && row.score != null ? row.score : "—"}</span>
          <span className="text-xs text-white/40"> /100{row.rankable && row.provisional ? " · provisional" : ""}</span>
        </span>
      </div>
      {recommended && best.length > 0 && <p className="text-sm text-amber-200/80">Ranked first on the current weights, strongest on {best.join(" and ")}.</p>}
      {p.eligibility_notes && <p className="text-sm text-white/60">{p.eligibility_notes}</p>}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-xs">
        {Object.entries(row.inputs).map(([k, v]) => (
          <div key={k} className="rounded-lg bg-white/5 p-2">
            <div className="text-white/40">{WEIGHT_LABELS[k]}</div>
            <div className={v == null ? "text-yellow-300" : "text-white"}>{v == null ? "Unknown" : `${v.toFixed(1)} / 10`}</div>
          </div>
        ))}
      </div>
      <div className="text-sm text-white/70">
        <span className="text-white/40">Monthly cost ({p.cost_basis || "estimated"}): </span>
        low {money(row.costs[0])} · expected {money(row.costs[1])} · high {money(row.costs[2])}
        <div className="text-xs text-white/40">
          {p.percent_fee_bps != null ? `${fromMinor(p.percent_fee_bps)}%` : "% fee unknown"} + {p.fixed_fee_minor != null ? `${currency} ${fromMinor(p.fixed_fee_minor)}` : "fixed fee unknown"} per payment
          {p.payout_days != null && ` · payout in about ${p.payout_days} days`}{p.pricing_assumptions && ` · ${p.pricing_assumptions}`}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
        {p.source_url && <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-amber-400 hover:underline"><ExternalLink className="w-3 h-3" />Source</a>}
        <span>{p.verification_status === "owner_verified" ? "Verified by owner" : "Not yet verified"}{p.verified_on && ` · ${p.verified_on}`}{p.jurisdiction && ` · ${p.jurisdiction}`}</span>
        <span className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => onEdit(p)}><Pencil className="w-3 h-3 mr-1" />Edit</Button>
          <Button size="sm" variant="outline" onClick={() => onExclude(p)}>{p.excluded ? "Remove exclusion" : "Exclude"}</Button>
          {row.rankable && ["discovered", "selected"].includes(p.status || "discovered") && (
            <Button size="sm" onClick={() => onSelect(p)}>{p.status === "selected" ? "Unselect" : "Select"}</Button>
          )}
        </span>
      </div>
    </div>
  );
}