import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, CreditCard, MapPin, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { formatBRL, formatDateBR, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";

export function OrdersTab() {
  const { user } = useAuth();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: pedidos = [], isLoading } = useQuery({
    queryKey: ["account", "pedidos", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos")
        .select(
          "id, data_pedido, valor_total, status, enderecos(identificacao_endereco, rua, numero, complemento, bairro, cidade, estado, cep), pagamentos(id, metodo, status, valor), itens_pedido(id, quantidade, preco_unit, tamanhos_produto(tamanho, produtos(id, nome, imagem_url)))",
        )
        .neq("status", "carrinho")
        .order("data_pedido", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="display-title text-2xl sm:text-3xl">Meus pedidos</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando histórico de pedidos...</p>
      ) : pedidos.length === 0 ? (
        <div className="border border-border bg-card p-10 text-center">
          <Package className="mx-auto h-9 w-9 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Você ainda não realizou nenhum pedido.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pedidos.map((pedido) => {
            const isOpen = expandedId === pedido.id;
            const pagamento = pedido.pagamentos?.[0];
            const end = pedido.enderecos;
            return (
              <div key={pedido.id} className="border border-border bg-card">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : pedido.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-muted/30"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="display-title text-xl">Pedido #{pedido.id}</span>
                      <span className="bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-primary-foreground">
                        {ORDER_STATUS_LABELS[pedido.status] ?? pedido.status}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      Realizado em {formatDateBR(pedido.data_pedido)} ·{" "}
                      {pedido.itens_pedido?.length ?? 0} item(ns)
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-base font-bold text-primary">
                      {formatBRL(Number(pedido.valor_total))}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="space-y-5 border-t border-border bg-background/60 p-5">
                    <div className="space-y-2.5">
                      <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
                        Itens adquiridos
                      </p>
                      <div className="divide-y divide-border border border-border bg-card">
                        {(pedido.itens_pedido ?? []).map((item) => {
                          const prod = item.tamanhos_produto?.produtos;
                          return (
                            <div key={item.id} className="flex items-center gap-3 p-3 text-sm">
                              {prod && (
                                <img
                                  src={prod.imagem_url}
                                  alt={prod.nome}
                                  className="h-14 w-12 shrink-0 bg-surface-dark object-cover"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{prod?.nome ?? "Produto"}</p>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  Tam: {item.tamanhos_produto?.tamanho ?? "-"} · Qtd:{" "}
                                  {item.quantidade} × {formatBRL(Number(item.preco_unit))}
                                </p>
                              </div>
                              <span className="font-semibold">
                                {formatBRL(Number(item.preco_unit) * item.quantidade)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {pagamento && (
                        <div className="space-y-1 border border-border bg-card p-4 text-xs">
                          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-primary">
                            <CreditCard className="h-3.5 w-3.5" />
                            Pagamento #{pagamento.id}
                          </p>
                          <p className="pt-1 font-medium text-foreground">{pagamento.metodo}</p>
                          <p className="text-muted-foreground">
                            Status: {PAYMENT_STATUS_LABELS[pagamento.status] ?? pagamento.status}
                          </p>
                          <p className="font-semibold text-foreground">
                            Valor: {formatBRL(Number(pagamento.valor))}
                          </p>
                        </div>
                      )}
                      {end && (
                        <div className="space-y-1 border border-border bg-card p-4 text-xs">
                          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-primary">
                            <MapPin className="h-3.5 w-3.5" />
                            Entrega ({end.identificacao_endereco})
                          </p>
                          <p className="pt-1 text-foreground">
                            {end.rua}, {end.numero}
                            {end.complemento ? ` - ${end.complemento}` : ""}
                          </p>
                          <p className="text-muted-foreground">
                            {end.bairro} — {end.cidade}/{end.estado} · CEP {end.cep}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}