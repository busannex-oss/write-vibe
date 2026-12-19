import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toMinor, fromMinor, logPaymentEvent } from "@/lib/paymentScoring";

const MONEY = [["percent_fee_bps", "Fee %"], ["fixed_fee_minor", "Fixed fee per payment"], ["monthly_fee_minor", "Monthly fee"]];
const NUMS = [["payout_days", "Payout days"], ["fit_score", "Offer & market fit (0-10)"], ["integration_score", "Ease of integration (0-10)"], ["tools_score", "Billing tools (0-10)"], ["checkout_score", "Checkout experience (0-10)"]];
const TEXT = [["eligibility_notes", "Eligibility notes"], ["pricing_assumptions", "Pricing assumptions"], ["source_url", "Source link"], ["jurisdiction", "Jurisdiction"], ["notes", "Notes"]];
const SELECTS = [
  ["type", "Type", ["direct_processor", "gateway", "merchant_of_record"]],
  ["eligibility", "Eligibility", ["unknown", "eligible", "conditional", "ineligible"]],
  ["cost_basis", "Cost basis", ["estimated", "published", "quoted"]]
];

export default function ProviderFormDialog({ provider, onClose, onSaved }) {
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  useEffect(() => {
    if (!provider) return;
    const f = { ...provider, verified: provider.verification_status === "owner_verified" };
    MONEY.forEach(([k]) => { f[k] = fromMinor(provider[k]); });
    setForm(f);
    setError("");
  }, [provider]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!String(form.name || "").trim()) return setError("Enter a provider name");
    const data = { name: form.name.trim() };
    for (const [k, label] of MONEY) {
      const v = form[k] ? toMinor(form[k]) : undefined;
      if (v === null) return setError(`${label} must be a number like 2.90`);
      data[k] = v;
    }
    NUMS.forEach(([k]) => { data[k] = form[k] === "" || form[k] == null ? undefined : Number(form[k]); });
    [...TEXT, ...SELECTS].forEach(([k]) => { data[k] = form[k] || undefined; });
    data.verification_status = form.verified ? "owner_verified" : "unverified";
    if (form.verified && provider.verification_status !== "owner_verified") data.verified_on = new Date().toISOString().slice(0, 10);
    const saved = provider.id ? await base44.entities.PaymentProvider.update(provider.id, data) : await base44.entities.PaymentProvider.create({ ...data, status: "discovered" });
    await logPaymentEvent(provider.id ? "provider_edited" : "provider_added", data.name, saved.id);
    onSaved();
  };

  return (
    <Dialog open={!!provider} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{provider?.id ? "Edit provider" : "Add provider or private quote"}</DialogTitle></DialogHeader>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="space-y-1 md:col-span-2"><Label htmlFor="pname">Name</Label><Input id="pname" value={form.name || ""} onChange={(e) => set("name", e.target.value)} /></div>
          {SELECTS.map(([k, label, opts]) => (
            <div key={k} className="space-y-1"><Label htmlFor={k}>{label}</Label>
              <select id={k} className="w-full h-9 rounded-md border px-3 text-sm capitalize" value={form[k] || ""} onChange={(e) => set(k, e.target.value)}>
                <option value="">Not set</option>{opts.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
              </select></div>
          ))}
          {MONEY.map(([k, label]) => <div key={k} className="space-y-1"><Label htmlFor={k}>{label}</Label><Input id={k} value={form[k] ?? ""} placeholder="Unknown" onChange={(e) => set(k, e.target.value)} /></div>)}
          {NUMS.map(([k, label]) => <div key={k} className="space-y-1"><Label htmlFor={k}>{label}</Label><Input id={k} type="number" min="0" value={form[k] ?? ""} placeholder="Unknown" onChange={(e) => set(k, e.target.value)} /></div>)}
          {TEXT.map(([k, label]) => <div key={k} className="space-y-1 md:col-span-2"><Label htmlFor={k}>{label}</Label><Input id={k} value={form[k] || ""} onChange={(e) => set(k, e.target.value)} /></div>)}
          <label className="md:col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.verified} onChange={(e) => set("verified", e.target.checked)} />
            I checked these details against the source or my quote
          </label>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></div>
      </DialogContent>
    </Dialog>
  );
}