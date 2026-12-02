import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDateBR, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";

const ORDER_STATUSES = ["pendente", "aprovado", "enviado", "concluido", "cancelado"] as const;

export function AdminOrdersTab() {
  const queryClient = useQueryClient();

  const { data: pedidos = [], isLoading } = useQuery({
    queryKey: ["admin", "pedidos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos")
        .select(
          "id, data_pedido, valor_total, status, profiles(nome, email), enderecos(rua, numero, bairro, cidade, estado, cep), pagamentos(id, metodo, status, valor), itens_pedido(id, quantidade, preco_unit, tamanhos_produto(tamanho, produtos(nome)))",
        )
        .neq("status", "carrinho")
        .order("data_pedido", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleStatusChange(pedidoId: number, status: string) {
    const { error } = await supabase.from("pedidos").update({ status }).eq("id", pedidoId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Status do pedido #${pedidoId} atualizado para ${ORDER_STATUS_LABELS[status] ?? status}.`);
    await queryClient.invalidateQueries({ queryKey: ["admin", "pedidos"] });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="display-title text-2xl sm:text-3xl">Pedidos da loja ({pedidos.length})</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando pedidos...</p>
      ) : pedidos.length === 0 ? (
        <div className="border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhum pedido finalizado ainda.
        </div>
      ) : (
        <div className="space-y-4">
          {pedidos.map((pedido) => {
            const pag = pedido.pagamentos?.[0];
            const prof = pedido.profiles;
            const end = pedido.enderecos;
            return (
              <div key={pedido.id} className="space-y-4 border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                  <div>
                    <p className="display-title text-xl">
                      Pedido #{pedido.id} — {formatBRL(Number(pedido.valor_total))}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {prof?.nome ?? "Cliente"} ({prof?.email ?? "-"}) ·{" "}
                      {formatDateBR(pedido.data_pedido)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${pedido.id}`}
                      className="font-mono text-[10px] uppercase text-muted-foreground"
                    >
                      Status:
                    </label>
                    <select
                      id={`status-${pedido.id}`}
                      value={pedido.status}
                      onChange={(e) => void handleStatusChange(pedido.id, e.target.value)}
                      className="border border-input bg-background px-3 py-1.5 font-mono text-xs uppercase outline-none focus:border-primary"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st] ?? st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">Itens</p>
                    {(pedido.itens_pedido ?? []).map((item) => (
                      <p key={item.id}>
                        {item.quantidade}× {item.tamanhos_produto?.produtos?.nome ?? "Produto"} (
                        {item.tamanhos_produto?.tamanho ?? "-"}) —{" "}
                        {formatBRL(Number(item.preco_unit))}
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {pag && (
                      <p>
                        <strong>Pagamento:</strong> {pag.metodo} (
                        {PAYMENT_STATUS_LABELS[pag.status] ?? pag.status})
                      </p>
                    )}
                    {end && (
                      <p className="text-muted-foreground">
                        <strong>Entrega:</strong> {end.rua}, {end.numero}, {end.bairro} —{" "}
                        {end.cidade}/{end.estado} ({end.cep})
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}