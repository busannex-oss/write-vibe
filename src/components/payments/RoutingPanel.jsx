import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Tag } from "lucide-react";
import ConnectionCard from "./ConnectionCard";
import SaleSetupDialog from "./SaleSetupDialog";

const pricedEdition = (book) => (book.editions || []).find((e) => Number(e.price) > 0) || null;

export default function RoutingPanel() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState("");
  const [editing, setEditing] = useState(null);

  const { data: providers = [] } = useQuery({
    queryKey: ["paymentProviders"],
    queryFn: () => base44.entities.PaymentProvider.list("-created_date", 100)
  });
  const { data: routes = [] } = useQuery({
    queryKey: ["paymentRoutes"],
    queryFn: () => base44.entities.PaymentRoute.list("-created_date", 200)
  });
  const { data: books = [], isLoading } = useQuery({
    queryKey: ["routeBooks"],
    queryFn: async () => (await base44.entities.Book.filter({}, { sort: "-updated_date", limit: 100 })).items
  });

  const approved = providers.filter((p) => p.checkout_enabled);

  const assign = async (book, providerId) => {
    setSaving(book.id);
    try {
      const me = await base44.auth.me();
      const provider = providers.find((p) => p.id === providerId);
      const existing = routes.find((r) => r.book_id === book.id);
      const payload = {
        provider_id: providerId,
        provider_name: provider?.name || "",
        approved_by: me.email,
        approved_at: new Date().toISOString()
      };
      if (existing) {
        await base44.entities.PaymentRoute.update(existing.id, payload);
      } else {
        await base44.entities.PaymentRoute.create({
          ...payload,
          book_id: book.id,
          book_title: book.title,
          status: "active"
        });
      }
      queryClient.invalidateQueries({ queryKey: ["paymentRoutes"] });
    } finally {
      setSaving("");
    }
  };

  return (
    <div className="space-y-6">
      <ConnectionCard />

      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-white text-base">Routing per book</CardTitle>
          <CardDescription className="text-white/40">
            Each book's sales are pinned to the connection chosen here. A submitted attempt never moves to another
            connection once it has started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!approved.length ? (
            <p className="text-sm text-white/40 py-8 text-center">
              Approve a connection for checkout above before routing books.
            </p>
          ) : isLoading ? (
            <div className="py-10 text-center">
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin mx-auto" />
            </div>
          ) : !books.length ? (
            <p className="text-sm text-white/40 py-8 text-center">No books yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-white/40 text-xs uppercase tracking-wider">
                    {["Book", "Direct sale", "Route", "Approved", ""].map((h) => (
                      <th key={h} className="text-left py-3 px-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {books.map((book) => {
                    const route = routes.find((r) => r.book_id === book.id);
                    const edition = pricedEdition(book);
                    return (
                      <tr key={book.id} className="hover:bg-white/5">
                        <td className="py-3 px-2">
                          <p className="text-white font-medium truncate max-w-[200px]">{book.title}</p>
                          <p className="text-white/40 text-xs">{book.status?.replace(/_/g, " ")}</p>
                        </td>
                        <td className="py-3 px-2">
                          {edition ? (
                            <span className="text-white/70 text-xs whitespace-nowrap">
                              {edition.format} · {edition.currency || "USD"} {Number(edition.price).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-yellow-300/70 text-xs">No price set</span>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing(book)}
                            className="ml-2 h-7 px-2 text-xs text-amber-300 hover:bg-amber-500/10 gap-1"
                          >
                            <Tag className="w-3 h-3" />
                            {edition ? "Edit" : "Set price"}
                          </Button>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={route?.provider_id || ""}
                            onChange={(e) => assign(book, e.target.value)}
                            disabled={saving === book.id}
                            className="h-9 px-3 rounded-md bg-white/5 border border-white/20 text-white text-sm"
                          >
                            <option value="">Not routed</option>
                            {approved.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.mode || "test"})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2 text-white/50 text-xs">{route?.approved_by || "—"}</td>
                        <td className="py-3 px-2">
                          {saving === book.id ? (
                            <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                          ) : route ? (
                            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs">
                              {route.status}
                            </Badge>
                          ) : null}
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

      {editing && <SaleSetupDialog book={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}