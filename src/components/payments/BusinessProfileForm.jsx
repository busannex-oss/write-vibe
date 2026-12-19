import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toMinor, fromMinor, logPaymentEvent } from "@/lib/paymentScoring";

const TEXT = [
  ["merchant_country", "Merchant country", "US"],
  ["customer_markets", "Customer markets", "US, CA, UK"],
  ["currencies", "Currencies (primary first)", "USD"],
  ["industry", "Industry", "Publishing software"],
  ["payment_methods", "Payment methods", "Cards, Apple Pay"],
  ["billing_intervals", "Billing intervals", "Monthly, yearly"],
  ["excluded_providers", "Excluded providers", "Names to leave out"],
  ["volume_low", "Payments per month (low)", "20"],
  ["volume_expected", "Payments per month (expected)", "100"],
  ["volume_high", "Payments per month (high)", "500"],
  ["avg_ticket", "Average payment amount", "49.00"]
];
const OFFERS = ["Memberships & subscriptions", "One-time services", "Deposits & installments", "Physical products", "Digital products", "Add-ons", "Split payouts / marketplace"];

export default function BusinessProfileForm({ profile }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...profile, avg_ticket: fromMinor(profile?.avg_ticket_minor), offer_types: profile?.offer_types || [] });
  }, [profile]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const unanswered = TEXT.filter(([k]) => k !== "excluded_providers" && !String(form[k] ?? "").trim()).length + (form.offer_types?.length ? 0 : 1);

  const save = async () => {
    const ticket = form.avg_ticket ? toMinor(form.avg_ticket) : undefined;
    if (ticket === null) return setError("Enter the average payment as a number like 49.00");
    setError("");
    setSaving(true);
    const { avg_ticket, id, created_date, updated_date, created_by, created_by_id, ...rest } = form;
    const data = { ...rest, avg_ticket_minor: ticket };
    ["volume_low", "volume_expected", "volume_high"].forEach((k) => { data[k] = Number(form[k]) || undefined; });
    if (profile?.id) await base44.entities.PaymentBusinessProfile.update(profile.id, data);
    else await base44.entities.PaymentBusinessProfile.create(data);
    await logPaymentEvent("business_profile_saved", "Business profile updated");
    await qc.invalidateQueries({ queryKey: ["paymentProfile"] });
    setSaving(false);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-5">
      {unanswered > 0 && <p className="text-sm text-amber-300">{unanswered} unanswered — rankings that depend on them stay provisional.</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {TEXT.map(([k, label, ph]) => (
          <div key={k} className="space-y-1">
            <Label htmlFor={k} className="text-white/70">{label}</Label>
            <Input id={k} value={form[k] ?? ""} placeholder={ph} onChange={(e) => set(k, e.target.value)} />
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="mor" className="text-white/70">Merchant of record</Label>
          <select id="mor" className="w-full h-9 rounded-md border px-3 text-sm" value={form.merchant_of_record_preference || "no_preference"} onChange={(e) => set("merchant_of_record_preference", e.target.value)}>
            <option value="no_preference">No preference</option>
            <option value="prefer">Prefer a merchant of record</option>
            <option value="avoid">Avoid a merchant of record</option>
          </select>
        </div>
      </div>
      <fieldset>
        <legend className="text-sm text-white/70 mb-2">What you sell</legend>
        <div className="flex flex-wrap gap-2">
          {OFFERS.map((o) => {
            const on = form.offer_types?.includes(o);
            return (
              <button key={o} type="button" aria-pressed={on} onClick={() => set("offer_types", on ? form.offer_types.filter((x) => x !== o) : [...(form.offer_types || []), o])}
                className={`px-3 py-1.5 rounded-full text-sm border ${on ? "bg-amber-500/20 border-amber-500/50 text-amber-300" : "border-white/10 text-white/60"}`}>{o}</button>
            );
          })}
        </div>
      </fieldset>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
    </div>
  );
}