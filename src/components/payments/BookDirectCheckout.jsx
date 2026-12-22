import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, ShoppingCart } from "lucide-react";

const label = (e) => (e.format || "edition").replace(/_/g, " ");

export default function BookDirectCheckout({ book }) {
  const editions = (book?.editions || []).filter((e) => Number(e.price) > 0);
  const [editionId, setEditionId] = useState(editions[0]?.edition_id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const checkoutState = new URLSearchParams(window.location.search).get("checkout");
  const selected = editions.find((e) => e.edition_id === editionId) || editions[0];

  if (!editions.length) return null;

  const buy = async () => {
    setError("");
    setBusy(true);

    // Stripe Checkout must be a top-level page; when framed, open the tab
    // synchronously so the popup blocker keeps the user's activation.
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open("", "_blank") : null;
    if (isFramed && !tab) {
      setBusy(false);
      setError("Allow popups to continue to checkout.");
      return;
    }
    if (tab) tab.opener = null;

    try {
      const res = await base44.functions.invoke("bookCheckout", {
        book_id: book.id,
        edition_id: selected?.edition_id || "",
        quantity: 1
      });
      const url = res.data?.url;
      if (!url) throw new Error(res.data?.error || "Checkout is not available right now.");
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (e) {
      tab?.close();
      setError(e?.response?.data?.error || e.message);
      setBusy(false);
    }
  };

  return (
    <section id="direct" className="py-20 px-6 border-y border-white/10 bg-slate-950">
      <div className="max-w-3xl mx-auto text-center space-y-6">
        {checkoutState === "success" && (
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-4 py-2 text-emerald-300 text-sm">
            <CheckCircle2 className="w-4 h-4" /> Payment received. Thank you for your order.
          </div>
        )}

        <div>
          <h2 className="text-3xl font-bold text-white">Buy direct from the author</h2>
          <p className="text-white/50 mt-2">Secure checkout, instant confirmation.</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {editions.length > 1 && (
            <select
              value={editionId}
              onChange={(e) => setEditionId(e.target.value)}
              className="h-11 px-4 rounded-lg bg-white/5 border border-white/20 text-white text-sm capitalize"
            >
              {editions.map((e) => (
                <option key={e.edition_id || e.format} value={e.edition_id || ""}>
                  {label(e)}
                </option>
              ))}
            </select>
          )}
          <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 text-sm py-2 px-3">
            {selected?.currency || "USD"} {Number(selected?.price || 0).toFixed(2)}
          </Badge>
          <Button
            onClick={buy}
            disabled={busy}
            className="h-11 px-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 gap-2"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
            Buy {selected ? label(selected) : "now"}
          </Button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </section>
  );
}