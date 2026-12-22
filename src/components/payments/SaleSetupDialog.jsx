import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

const FORMATS = ["ebook", "paperback", "hardcover", "audiobook"];
const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD"];

export default function SaleSetupDialog({ book, onClose }) {
  const queryClient = useQueryClient();
  const existing = (book.editions || []).find((e) => Number(e.price) > 0) || (book.editions || [])[0] || null;
  const [format, setFormat] = useState(existing?.format || "ebook");
  const [price, setPrice] = useState(existing?.price ? String(existing.price) : "");
  const [currency, setCurrency] = useState(existing?.currency || "USD");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a price greater than zero.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const editions = [...(book.editions || [])];
      const index = editions.findIndex((e) => e.format === format);
      const edition = {
        ...(index >= 0 ? editions[index] : {}),
        edition_id: (index >= 0 ? editions[index].edition_id : "") || crypto.randomUUID(),
        format,
        price: amount,
        currency,
        status: "ready"
      };
      if (index >= 0) editions[index] = edition;
      else editions.push(edition);

      await base44.entities.Book.update(book.id, { editions });
      queryClient.invalidateQueries({ queryKey: ["routeBooks"] });
      onClose();
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md">
        <div className="p-5 border-b border-white/10">
          <h3 className="text-base font-bold text-white">Direct sale — {book.title}</h3>
          <p className="text-xs text-white/40 mt-1">
            The price is stored on the book, so buyers can never choose it.
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <Label className="text-white/60 text-xs mb-1 block">Format</Label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full h-9 px-3 rounded-md bg-white/5 border border-white/20 text-white text-sm capitalize"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>{f.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-white/60 text-xs mb-1 block">Price</Label>
              <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div>
              <Label className="text-white/60 text-xs mb-1 block">Currency</Label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-white/5 border border-white/20 text-white text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="p-5 border-t border-white/10 flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose} className="text-white/60">Cancel</Button>
          <Button
            onClick={save}
            disabled={busy}
            className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Save price
          </Button>
        </div>
      </div>
    </div>
  );
}