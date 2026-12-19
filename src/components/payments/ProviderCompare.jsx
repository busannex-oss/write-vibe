import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Search } from "lucide-react";
import { scoreProviders, logPaymentEvent } from "@/lib/paymentScoring";
import { researchProviders } from "@/lib/paymentResearch";
import ScoreWeights from "@/components/payments/ScoreWeights";
import ProviderCard from "@/components/payments/ProviderCard";
import ProviderFormDialog from "@/components/payments/ProviderFormDialog";

export default function ProviderCompare({ profile }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [researching, setResearching] = useState(false);
  const [error, setError] = useState("");
  const { data: providers = [], isLoading } = useQuery({ queryKey: ["paymentProviders"], queryFn: () => base44.entities.PaymentProvider.list("name", 200) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["paymentProviders"] });

  const rows = scoreProviders(providers, profile);
  const currency = String(profile?.currencies || "").split(",")[0].trim().toUpperCase() || "USD";
  const top = rows.find((r) => r.rankable && r.score != null);

  const research = async () => {
    setResearching(true);
    setError("");
    try { await researchProviders(profile || {}, providers); await refresh(); }
    catch (e) { setError(e.message || "Research failed. Please try again."); }
    setResearching(false);
  };
  const saveWeights = async (score_weights) => {
    if (profile?.id) await base44.entities.PaymentBusinessProfile.update(profile.id, { score_weights });
    else await base44.entities.PaymentBusinessProfile.create({ score_weights });
    await logPaymentEvent("score_weights_changed", JSON.stringify(score_weights));
    qc.invalidateQueries({ queryKey: ["paymentProfile"] });
  };
  const change = async (p, data, action) => {
    await base44.entities.PaymentProvider.update(p.id, data);
    await logPaymentEvent(action, p.name, p.id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={research} disabled={researching}>
          {researching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
          {researching ? "Researching providers…" : "Research providers"}
        </Button>
        <Button variant="outline" onClick={() => setEditing({})}><Plus className="w-4 h-4 mr-2" />Add provider or quote</Button>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <ScoreWeights weights={profile?.score_weights} onChange={saveWeights} />
      {isLoading && <Loader2 className="w-6 h-6 animate-spin text-amber-500 mx-auto" />}
      {!isLoading && rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-white/50">
          No providers yet. Research providers from your business profile, or add one you already have a quote from.
        </p>
      )}
      {rows.map((row) => (
        <ProviderCard key={row.provider.id} row={row} currency={currency} recommended={row === top}
          onEdit={setEditing}
          onExclude={(p) => change(p, { excluded: !p.excluded, ...(!p.excluded && p.status === "selected" ? { status: "discovered" } : {}) }, p.excluded ? "provider_exclusion_removed" : "provider_excluded")}
          onSelect={(p) => change(p, { status: p.status === "selected" ? "discovered" : "selected" }, p.status === "selected" ? "provider_unselected" : "provider_selected")} />
      ))}
      <ProviderFormDialog provider={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
    </div>
  );
}