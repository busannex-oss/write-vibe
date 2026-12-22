import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Loader2 } from "lucide-react";

const STATUS_STYLES = {
  created: "bg-white/10 text-white/60 border-white/20",
  pending: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  paid: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/20 text-red-300 border-red-500/30",
  refunded: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  disputed: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  expired: "bg-white/10 text-white/50 border-white/20"
};

const fmt = (minor, currency = "USD") => `${(Number(minor || 0) / 100).toFixed(2)} ${currency}`;

export default function TransactionsPanel() {
  const { data: sales = [], isLoading } = useQuery({
    queryKey: ["bookSales"],
    queryFn: () => base44.entities.BookSale.list("-created_date", 200)
  });

  const { data: byBook = [] } = useQuery({
    queryKey: ["bookSalesByBook"],
    queryFn: async () => {
      const res = await base44.entities.BookSale.aggregate({
        query: { status: { $in: ["paid", "refunded", "disputed"] } },
        groupBy: "book_title",
        sum: ["amount_minor", "refunded_minor"]
      });
      return res?.rows || [];
    }
  });

  const gross = byBook.reduce((s, r) => s + Number(r.sum_amount_minor || 0), 0);
  const refunded = byBook.reduce((s, r) => s + Number(r.sum_refunded_minor || 0), 0);
  const paidCount = byBook.reduce((s, r) => s + Number(r.count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Book sales", value: fmt(gross) },
          { label: "Refunded", value: fmt(refunded) },
          { label: "Net", value: fmt(gross - refunded) },
          { label: "Paid orders", value: paidCount }
        ].map((s) => (
          <Card key={s.label} className="bg-white/5 border-white/10">
            <CardContent className="py-4 flex items-center gap-3">
              <DollarSign className="w-7 h-7 text-amber-400 flex-shrink-0" />
              <div>
                <p className="text-xs text-white/40">{s.label}</p>
                <p className="text-lg font-bold text-white">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-base">Sales by book</CardTitle>
          <CardDescription className="text-white/40">Settled sales only. Amounts in integer minor units.</CardDescription>
        </CardHeader>
        <CardContent>
          {!byBook.length ? (
            <p className="text-sm text-white/40 py-8 text-center">No settled book sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-white/40 text-xs uppercase tracking-wider">
                    {["Book", "Orders", "Gross", "Refunded", "Net"].map((h) => (
                      <th key={h} className="text-left py-3 px-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {byBook.map((r) => {
                    const net = Number(r.sum_amount_minor || 0) - Number(r.sum_refunded_minor || 0);
                    return (
                      <tr key={r.book_title} className="hover:bg-white/5">
                        <td className="py-3 px-2 text-white font-medium truncate max-w-[260px]">
                          {r.book_title || "Untitled"}
                        </td>
                        <td className="py-3 px-2 text-white/60">{r.count}</td>
                        <td className="py-3 px-2 text-white/80">{fmt(r.sum_amount_minor)}</td>
                        <td className="py-3 px-2 text-white/50">{fmt(r.sum_refunded_minor)}</td>
                        <td className="py-3 px-2 text-white font-semibold">{fmt(net)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-base">Transactions</CardTitle>
          <CardDescription className="text-white/40">Every attempt, newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 text-center">
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin mx-auto" />
            </div>
          ) : !sales.length ? (
            <p className="text-sm text-white/40 py-8 text-center">No transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-white/40 text-xs uppercase tracking-wider">
                    {["Date", "Book", "Buyer", "Amount", "Connection", "Status"].map((h) => (
                      <th key={h} className="text-left py-3 px-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sales.map((s) => (
                    <tr key={s.id} className="hover:bg-white/5">
                      <td className="py-3 px-2 text-white/50 whitespace-nowrap text-xs">
                        {s.created_date ? new Date(s.created_date).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-3 px-2 text-white/80 truncate max-w-[200px]">{s.book_title || "—"}</td>
                      <td className="py-3 px-2 text-white/50 truncate max-w-[160px]">{s.buyer_email || "Guest"}</td>
                      <td className="py-3 px-2 text-white font-semibold whitespace-nowrap">
                        {fmt(s.amount_minor, s.currency)}
                      </td>
                      <td className="py-3 px-2 text-white/50 text-xs">
                        {s.provider_name || "—"} · {s.connection_mode || "test"}
                      </td>
                      <td className="py-3 px-2">
                        <Badge className={`text-xs capitalize ${STATUS_STYLES[s.status] || ""}`}>{s.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}