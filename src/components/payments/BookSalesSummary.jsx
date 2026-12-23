import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, ArrowRight } from "lucide-react";

const amount = (minor) => (Number(minor || 0) / 100).toFixed(2);

export default function BookSalesSummary({ selectedBookId, onSelect }) {
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["salesByBookId"],
    queryFn: async () => {
      const res = await base44.entities.BookSale.aggregate({
        query: { status: { $in: ["paid", "refunded", "disputed"] } },
        groupBy: "book_id",
        sum: ["amount_minor", "refunded_minor", "quantity"]
      });
      return res?.rows || [];
    }
  });

  const { data: books = [] } = useQuery({
    queryKey: ["routeBooks"],
    queryFn: async () => (await base44.entities.Book.filter({}, { sort: "-updated_date", limit: 100 })).items
  });

  const bookMap = books.reduce((acc, b) => ({ ...acc, [b.id]: b }), {});

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-base">Revenue by book</CardTitle>
        <CardDescription className="text-white/40">
          Settled sales only, attributed by book id so each project's revenue stays separate. Select a book to see its
          orders.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="py-10 text-center">
            <Loader2 className="w-6 h-6 text-amber-500 animate-spin mx-auto" />
          </div>
        ) : !rows.length ? (
          <p className="text-sm text-white/40 py-8 text-center">No settled book sales yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-white/40 text-xs uppercase tracking-wider">
                  {["Book", "Orders", "Units", "Gross", "Refunded", "Net", ""].map((h) => (
                    <th key={h} className="text-left py-3 px-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r) => {
                  const book = bookMap[r.book_id];
                  const priced = (book?.editions || []).find((e) => Number(e.price) > 0);
                  const currency = priced?.currency || "USD";
                  const net = Number(r.sum_amount_minor || 0) - Number(r.sum_refunded_minor || 0);
                  const active = selectedBookId === r.book_id;
                  return (
                    <tr
                      key={r.book_id}
                      className={`cursor-pointer ${active ? "bg-amber-500/10" : "hover:bg-white/5"}`}
                      onClick={() => onSelect(active ? "" : r.book_id)}
                    >
                      <td className="py-3 px-2 text-white font-medium truncate max-w-[240px]">
                        {book?.title || "Deleted book"}
                      </td>
                      <td className="py-3 px-2 text-white/60">{r.count}</td>
                      <td className="py-3 px-2 text-white/60">{Number(r.sum_quantity || 0)}</td>
                      <td className="py-3 px-2 text-white/80 whitespace-nowrap">{currency} {amount(r.sum_amount_minor)}</td>
                      <td className="py-3 px-2 text-white/50 whitespace-nowrap">{currency} {amount(r.sum_refunded_minor)}</td>
                      <td className="py-3 px-2 text-white font-semibold whitespace-nowrap">{currency} {amount(net)}</td>
                      <td className="py-3 px-2">
                        <ArrowRight className={`w-4 h-4 ${active ? "text-amber-400" : "text-white/20"}`} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}