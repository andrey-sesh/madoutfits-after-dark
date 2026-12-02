import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, MapPin, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { formatBRL, ORDER_STATUS_LABELS, PAYMENT_METHODS, PAYMENT_STATUS_LABELS } from "@/lib/format";

export const Route = createFileRoute("/carrinho")({
  head: () => ({
    meta: [
      { title: "Carrinho & Finalização — MadOutfit's" },
      { name: "description", content: "Revise seu carrinho, escolha o endereço e finalize seu pedido." },
      { property: "og:title", content: "Carrinho & Finalização — MadOutfit's" },
      { property: "og:description", content: "Revise seu carrinho, escolha o endereço e finalize seu pedido." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CarrinhoPage,
});

interface CheckoutReceipt {
  pedido_id: number;
  pagamento_id: number;
  valor_total: number;
  status: string;
  pagamento_status: string;
  metodo: string;
}

function CarrinhoPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, total, updateQuantity, removeItem, refreshCart } = useCart();
  const queryClient = useQueryClient();

  const [selectedEnderecoId, setSelectedEnderecoId] = useState<number | null>(null);
  const [metodoPagamento, setMetodoPagamento] = useState<string>("PIX");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<CheckoutReceipt | null>(null);

  const { data: enderecos = [], isLoading: loadingEnderecos } = useQuery({
    queryKey: ["account", "enderecos", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enderecos")
        .select("*")
        .order("principal", { ascending: false })
        .order("id", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (enderecos.length === 0) {
      setSelectedEnderecoId(null);
      return;
    }
    const stillExists = enderecos.some((e) => e.id === selectedEnderecoId);
    if (!stillExists) {
      const principal = enderecos.find((e) => e.principal) ?? enderecos[0];
      setSelectedEnderecoId(principal?.id ?? null);
    }
  }, [enderecos, selectedEnderecoId]);

  async function handleCheckout() {
    if (!user) return;
    if (!selectedEnderecoId) {
      toast.error("Cadastre e selecione um endereço de entrega antes de finalizar.");
      return;
    }
    if (items.length === 0) {
      toast.error("Seu carrinho está vazio.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("finalizar_pedido", {
        _endereco_id: selectedEnderecoId,
        _metodo_pagamento: metodoPagamento,
      });
      if (error) throw error;
      const parsed = data as unknown as Omit<CheckoutReceipt, "metodo">;
      setReceipt({ ...parsed, metodo: metodoPagamento });
      await refreshCart();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["produto"] }),
        queryClient.invalidateQueries({ queryKey: ["account", "pedidos"] }),
      ]);
      toast.success(`Pedido #${parsed.pedido_id} finalizado com sucesso!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao finalizar pedido.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:py-20">
        <div className="space-y-6 border border-border bg-card p-7 text-center sm:p-10">
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
          <div className="space-y-2">
            <p className="eyebrow-label">Compra confirmada</p>
            <h1 className="display-title text-4xl">Pedido #{receipt.pedido_id}</h1>
            <p className="text-sm text-muted-foreground">
              Seu pedido foi registrado, o pagamento foi processado e o estoque foi atualizado
              automaticamente.
            </p>
          </div>

          <div className="space-y-2 border-y border-border py-4 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status do pedido</span>
              <span className="font-semibold uppercase">
                {ORDER_STATUS_LABELS[receipt.status] ?? receipt.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pagamento (#{receipt.pagamento_id})</span>
              <span className="font-medium">
                {receipt.metodo} ·{" "}
                {PAYMENT_STATUS_LABELS[receipt.pagamento_status] ?? receipt.pagamento_status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor total</span>
              <span className="font-bold text-primary">{formatBRL(Number(receipt.valor_total))}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/conta"
              className="flex-1 bg-primary px-6 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
            >
              Ver meus pedidos
            </Link>
            <Link
              to="/produtos"
              search={{ categoria: undefined, subcategoria: undefined }}
              className="flex-1 border border-foreground px-6 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-foreground hover:bg-foreground hover:text-background"
            >
              Continuar comprando
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <p className="eyebrow-label">Finalizar compra</p>
        <h1 className="display-title text-4xl sm:text-5xl">Meu carrinho</h1>
      </div>

      {items.length === 0 ? (
        <div className="border border-border bg-card px-6 py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-4 text-base font-medium">Seu carrinho está vazio.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Adicione peças do catálogo para prosseguir com seu pedido.
          </p>
          <Link
            to="/produtos"
            search={{ categoria: undefined, subcategoria: undefined }}
            className="mt-6 inline-block bg-primary px-7 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
          >
            Explorar produtos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="divide-y divide-border border border-border bg-card">
              {items.map((item) => (
                <div key={item.tamanhoProdutoId} className="flex gap-4 p-4 sm:p-5">
                  <Link
                    to="/produto/$produtoId"
                    params={{ produtoId: String(item.produtoId) }}
                    className="h-24 w-20 shrink-0 bg-surface-dark"
                  >
                    <img
                      src={item.imagemUrl}
                      alt={item.nome}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to="/produto/$produtoId"
                          params={{ produtoId: String(item.produtoId) }}
                          className="block truncate text-sm font-semibold hover:text-primary sm:text-base"
                        >
                          {item.nome}
                        </Link>
                        <p className="font-mono text-[11px] uppercase text-muted-foreground">
                          Tamanho: {item.tamanho} · Unit: {formatBRL(item.precoUnit)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeItem(item.tamanhoProdutoId)}
                        className="p-1 text-muted-foreground hover:text-primary"
                        aria-label={`Remover ${item.nome}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center border border-border">
                        <button
                          type="button"
                          onClick={() => void updateQuantity(item.tamanhoProdutoId, item.quantidade - 1)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-muted"
                          aria-label="Diminuir"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs font-semibold">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantidade >= item.estoqueDisponivel}
                          onClick={() => void updateQuantity(item.tamanhoProdutoId, item.quantidade + 1)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-muted disabled:opacity-35"
                          aria-label="Aumentar"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-primary sm:text-base">
                        {formatBRL(item.precoUnit * item.quantidade)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-5 border border-border bg-card p-5 sm:p-6">
              <h2 className="display-title text-2xl">Resumo &amp; Pagamento</h2>

              {authLoading ? (
                <p className="text-sm text-muted-foreground">Verificando conta...</p>
              ) : !user ? (
                <div className="space-y-3 border border-primary/30 bg-accent p-4">
                  <p className="text-sm font-medium text-foreground">
                    Entre ou crie sua conta para selecionar o endereço e finalizar o pedido.
                  </p>
                  <Link
                    to="/entrar"
                    search={{ next: "/carrinho" }}
                    className="inline-flex w-full items-center justify-center bg-primary py-3 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
                  >
                    Entrar / Cadastrar
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.12em] uppercase text-foreground">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        Endereço de entrega
                      </span>
                      <Link
                        to="/conta"
                        search={{ aba: "enderecos" }}
                        className="font-mono text-[11px] uppercase text-primary underline underline-offset-4"
                      >
                        Gerenciar
                      </Link>
                    </div>

                    {loadingEnderecos ? (
                      <p className="text-xs text-muted-foreground">Carregando endereços...</p>
                    ) : enderecos.length === 0 ? (
                      <div className="space-y-2 border border-border bg-muted/40 p-4 text-xs">
                        <p className="text-muted-foreground">
                          Você ainda não possui um endereço cadastrado.
                        </p>
                        <Link
                          to="/conta"
                          search={{ aba: "enderecos" }}
                          className="inline-block font-semibold uppercase text-primary underline"
                        >
                          + Cadastrar endereço agora
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {enderecos.map((end) => {
                          const active = selectedEnderecoId === end.id;
                          return (
                            <button
                              key={end.id}
                              type="button"
                              onClick={() => setSelectedEnderecoId(end.id)}
                              className={`w-full border p-3.5 text-left text-xs transition-colors ${
                                active
                                  ? "border-primary bg-accent"
                                  : "border-border bg-background hover:border-foreground/50"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-semibold uppercase">
                                  {end.identificacao_endereco}
                                </span>
                                {end.principal && (
                                  <span className="bg-primary px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-primary-foreground">
                                    Principal
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-foreground">
                                {end.rua}, {end.numero}
                                {end.complemento ? ` - ${end.complemento}` : ""}
                              </p>
                              <p className="text-muted-foreground">
                                {end.bairro} — {end.cidade}/{end.estado} · CEP {end.cep}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 border-t border-border pt-4">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.12em] uppercase text-foreground">
                      <CreditCard className="h-3.5 w-3.5 text-primary" />
                      Forma de pagamento
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {PAYMENT_METHODS.map((pm) => {
                        const active = metodoPagamento === pm.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setMetodoPagamento(pm.id)}
                            className={`border p-3 text-left transition-colors ${
                              active
                                ? "border-primary bg-accent"
                                : "border-border bg-background hover:border-foreground/50"
                            }`}
                          >
                            <p className="text-xs font-semibold text-foreground">{pm.label}</p>
                            <p className="text-[11px] text-muted-foreground">{pm.detail}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Frete</span>
                  <span className="font-medium text-foreground">Grátis</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase text-muted-foreground">
                    Valor total
                  </span>
                  <span className="font-display text-3xl text-primary">{formatBRL(total)}</span>
                </div>
              </div>

              {user && (
                <button
                  type="button"
                  disabled={submitting || !selectedEnderecoId}
                  onClick={() => void handleCheckout()}
                  className="w-full bg-primary py-4 text-xs font-semibold tracking-[0.16em] uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-45"
                >
                  {submitting ? "Processando pagamento..." : "Confirmar e pagar"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}