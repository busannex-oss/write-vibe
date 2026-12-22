import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, PauseCircle, RefreshCw, ShieldCheck } from "lucide-react";

export default function ConnectionCard() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const { data: providers = [] } = useQuery({
    queryKey: ["paymentProviders"],
    queryFn: () => base44.entities.PaymentProvider.list("-created_date", 100)
  });
  const stripe = providers.find((p) => p.name === "Stripe") || null;

  const run = async (action) => {
    setBusy(action);
    setError("");
    try {
      await base44.functions.invoke("paymentConnections", { action });
      queryClient.invalidateQueries({ queryKey: ["paymentProviders"] });
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <Card className="bg-white/5 border-white/10">
      <CardContent className="py-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-white font-semibold">Stripe connection</p>
            <p className="text-xs text-white/40 mt-0.5">
              {stripe?.external_account_id
                ? `Account ${stripe.external_account_id} · ${stripe.mode || "test"} mode · verified ${stripe.verified_at ? new Date(stripe.verified_at).toLocaleString() : "—"}`
                : "Not verified yet. Confirm the account before any payment is taken."}
            </p>
          </div>
          {stripe?.checkout_enabled ? (
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">Checkout approved</Badge>
          ) : (
            <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">Checkout off</Badge>
          )}
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => run("verify")}
            disabled={!!busy}
            className="border-white/20 text-white/80 gap-1.5"
          >
            {busy === "verify" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {stripe?.external_account_id ? "Re-verify" : "Verify connection"}
          </Button>
          <Button
            size="sm"
            onClick={() => run("approve")}
            disabled={!!busy || !stripe?.external_account_id || !!stripe?.checkout_enabled}
            className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 gap-1.5"
          >
            {busy === "approve" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            Approve for checkout
          </Button>
          {stripe?.checkout_enabled && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => run("revoke")}
              disabled={!!busy}
              className="text-orange-300 hover:bg-orange-500/10 gap-1.5"
            >
              {busy === "revoke" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PauseCircle className="w-3.5 h-3.5" />}
              Pause checkout
            </Button>
          )}
        </div>

        {stripe?.checkout_approved_by && (
          <p className="text-[11px] text-white/30 flex items-center gap-1.5">
            <CheckCircle2 className="w-3 h-3 text-emerald-500/60" />
            Approved by {stripe.checkout_approved_by} on{" "}
            {stripe.checkout_approved_at ? new Date(stripe.checkout_approved_at).toLocaleString() : "—"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}