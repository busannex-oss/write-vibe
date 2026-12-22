import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

const fmt = (minor) => `$${(Number(minor || 0) / 100).toFixed(2)}`;

function Proof({ label, value, tone = "text-white" }) {
  return (
    <div>
      <p className="text-xs text-white/40">{label}</p>
      <p className={`text-lg font-bold ${tone}`}>{value}</p>
    </div>
  );
}

export default function ReconciliationPanel() {
  const queryClient = useQueryClient();
  const base = subMonths(new Date(), 1);
  const [start, setStart] = useState(format(startOfMonth(base), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(endOfMonth(base), "yyyy-MM-dd"));
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const { data: periods = [] } = useQuery({
    queryKey: ["reconciliationPeriods"],
    queryFn: () => base44.entities.ReconciliationPeriod.list("-created_date", 50)
  });

  const run = async (action) => {
    setBusy(action);
    setError("");
    try {
      const res = await base44.functions.invoke("paymentsReconcile", {
        action,
        period_start: start,
        period_end: end
      });
      setResult(res.data?.computed || null);
      queryClient.invalidateQueries({ queryKey: ["reconciliationPeriods"] });
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
    } finally {
      setBusy("");
    }
  };

  const finalize = async (id) => {
    setBusy(id);
    setError("");
    try {
      await base44.functions.invoke("paymentsReconcile", { action: "finalize", id });
      queryClient.invalidateQueries({ queryKey: ["reconciliationPeriods"] });
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-base">Reconcile a period</CardTitle>
          <CardDescription className="text-white/40">
            Two independent balance proofs at the same cutoff: statement activity from the provider and the adjusted
            ledger from recorded sales. Nothing here posts to a ledger.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label className="text-white/60 text-xs mb-1 block">Period start</Label>
              <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-40" />
            </div>
            <div>
              <Label className="text-white/60 text-xs mb-1 block">Period end</Label>
              <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-40" />
            </div>
            <Button
              onClick={() => run("preview")}
              disabled={!!busy}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 gap-1.5"
            >
              {busy === "preview" ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Run reconciliation
            </Button>
            {result && (
              <Button variant="outline" onClick={() => run("save")} disabled={!!busy} className="border-white/20">
                {busy === "save" ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Save as draft
              </Button>
            )}
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          {result && (
            <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Proof label="Statement activity" value={fmt(result.statement_activity_minor)} />
                <Proof label="Adjusted ledger" value={fmt(result.adjusted_ledger_minor)} />
                <Proof
                  label="Difference"
                  value={fmt(result.difference_minor)}
                  tone={result.difference_minor === 0 ? "text-emerald-400" : "text-red-400"}
                />
                <div>
                  <p className="text-xs text-white/40">Controls</p>
                  {result.controls_passed ? (
                    <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 mt-1">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Passed
                    </Badge>
                  ) : (
                    <Badge className="bg-red-500/20 text-red-300 border-red-500/30 mt-1">
                      <AlertTriangle className="w-3 h-3 mr-1" /> Not passed
                    </Badge>
                  )}
                </div>
              </div>

              <div className="text-xs text-white/40 space-y-1">
                <p>{result.sale_count} sales in period · {result.statement_entry_count} statement entries · {result.excluded_count} sales outside the period excluded</p>
                {!!result.missing_periods?.length && (
                  <p className="text-yellow-300/80">Missing periods: {result.missing_periods.join(", ")}</p>
                )}
                {!!result.unmapped_accounts?.length && (
                  <p className="text-yellow-300/80">Unmapped activity types: {result.unmapped_accounts.join(", ")}</p>
                )}
              </div>

              {!!result.exceptions?.length && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-white/60">Unresolved exceptions</p>
                  {result.exceptions.map((x, i) => (
                    <p key={i} className="text-xs text-white/50">
                      <span className="text-red-300">{x.type.replace(/_/g, " ")}</span> · {x.book_title || x.ref} ·{" "}
                      {fmt(x.amount_minor)} — {x.detail}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-base">Reconciliation history</CardTitle>
          <CardDescription className="text-white/40">
            A period is only marked reconciled after controls pass and a reviewer finalizes it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!periods.length ? (
            <p className="text-sm text-white/40 py-8 text-center">No reconciliation runs yet.</p>
          ) : (
            <div className="space-y-2">
              {periods.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-white text-sm font-medium">{p.label}</p>
                    <p className="text-white/40 text-xs">
                      Statement {fmt(p.statement_activity_minor)} · Ledger {fmt(p.adjusted_ledger_minor)} · Difference{" "}
                      {fmt(p.difference_minor)} · prepared by {p.prepared_by}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge
                      className={
                        p.status === "reconciled"
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : "bg-white/10 text-white/60 border-white/20"
                      }
                    >
                      {p.status}
                    </Badge>
                    {p.status !== "reconciled" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => finalize(p.id)}
                        disabled={!!busy || !p.controls_passed}
                        className="border-white/20 text-xs"
                      >
                        {busy === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Finalize"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}