import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Loader2, Receipt, X } from "lucide-react";
import BookSalesSummary from "./BookSalesSummary";

const STATUS_STYLES = {
  created: "bg-white/10 text-white/60 border-white/20",
  pending: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  paid: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/20 text-red-300 border-red-500/30",
  refunded: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  disputed: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  expired: "bg-white/10 text-white/50 border-white/20"
};

const fmt = (minor, currency = "USD") => `${currency} ${(Number(minor || 0) / 100).toFixed(2)}`;

export default function TransactionsPanel() {
  const [bookId, setBookId] = useState("");

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ["bookSales", bookId],
    queryFn: async () => {
      const page = await base44.entities.BookSale.filter(
        bookId ? { book_id: bookId } : {},
        { sort: "-created_date", limit: 200 }
      );
      return page.items;
    }
  });

  const { data: books = [] } = useQuery({
    queryKey: ["routeBooks"],
    queryFn: async () => (await base44.entities.Book.filter({}, { sort: "-updated_date", limit: 100 })).items
  });

  const selectedBook = books.find((b) => b.id === bookId);
  const paidOrders = sales.filter((s) => s.status === "paid").length;
  const units = sales
    .filter((s) => ["paid", "refunded", "disputed"].includes(s.status))
    .reduce((sum, s) => sum + Number(s.quantity || 1), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Books in view", value: selectedBook ? 1 : new Set(sales.map((s) => s.book_id)).size, icon: BookOpen },
          { label: "Paid orders", value: paidOrders, icon: Receipt },
          { label: "Units sold", value: units, icon: Receipt },
          { label: "Attempts", value: sales.length, icon: Receipt }
        ].map((s) => (
          <Card key={s.label} className="bg-white/5 border-white/10">
            <CardContent className="py-4 flex items-center gap-3">
              <s.icon className="w-7 h-7 text-amber-400 flex-shrink-0" />
              <div>
                <p className="text-xs text-white/40">{s.label}</p>
                <p className="text-lg font-bold text-white">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <BookSalesSummary selectedBookId={bookId} onSelect={setBookId} />

      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-white text-base">
                {selectedBook ? `Orders — ${selectedBook.title}` : "All transactions"}
              </CardTitle>
              <CardDescription className="text-white/40">Every attempt, newest first.</CardDescription>
            </div>
            {selectedBook && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setBookId("")}
                className="text-white/60 gap-1 h-8"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </Button>
            )}
          </div>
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