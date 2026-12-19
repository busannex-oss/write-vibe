import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import BusinessProfileForm from "@/components/payments/BusinessProfileForm";
import ProviderCompare from "@/components/payments/ProviderCompare";

const TABS = [["profile", "Business Profile"], ["compare", "Discover & Compare"]];

export default function PaymentsAdmin() {
  const [tab, setTab] = useState("profile");
  const { data: profile, isLoading } = useQuery({
    queryKey: ["paymentProfile"],
    queryFn: async () => (await base44.entities.PaymentBusinessProfile.list("-created_date", 1))[0] || null
  });

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Payments</h1>
        <p className="text-white/50 text-sm">Describe the business, then compare payment processors and choose which to pursue. Nothing here takes or routes payments.</p>
      </div>
      <div role="tablist" className="flex gap-2 border-b border-white/10">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === key ? "border-amber-500 text-amber-400" : "border-transparent text-white/50 hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>
      {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-amber-500 mx-auto" />
        : tab === "profile" ? <BusinessProfileForm profile={profile} /> : <ProviderCompare profile={profile} />}
    </div>
  );
}