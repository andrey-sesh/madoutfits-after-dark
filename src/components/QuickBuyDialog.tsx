import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/lib/cart-context";
import { getEffectivePrice } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";

export function QuickBuyDialog() {
  const { quickBuyProduct, closeQuickBuy, addItem } = useCart();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!quickBuyProduct) return null;

  const available = quickBuyProduct.tamanhos.filter((t) => t.estoque > 0);
  const chosen = available.find((t) => t.id === selectedId) ?? available[0] ?? null;

  async function handleConfirm() {
    if (!quickBuyProduct || !chosen) return;
    setSubmitting(true);
    const ok = await addItem(quickBuyProduct, chosen, 1);
    setSubmitting(false);
    if (ok) {
      setSelectedId(null);
      closeQuickBuy();
    }
  }

  return (
    <Dialog open={Boolean(quickBuyProduct)} onOpenChange={(o) => !o && closeQuickBuy()}>
      <DialogContent className="max-w-md border border-border bg-background p-6">
        <DialogHeader>
          <DialogTitle className="display-title text-2xl">Escolha o tamanho</DialogTitle>
        </DialogHeader>

        <div className="flex gap-4">
          <img
            src={quickBuyProduct.imagem_url}
            alt={quickBuyProduct.nome}
            className="h-24 w-20 shrink-0 bg-surface-dark object-cover"
          />
          <div className="space-y-1">
            <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
              {quickBuyProduct.categoria_nome} · {quickBuyProduct.subcategoria_nome}
            </p>
            <p className="text-sm font-semibold text-foreground">{quickBuyProduct.nome}</p>
            <p className="text-base font-bold text-primary">
              {formatBRL(getEffectivePrice(quickBuyProduct))}
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
            Tamanhos disponíveis
          </p>
          <div className="grid grid-cols-4 gap-2">
            {quickBuyProduct.tamanhos.map((tam) => {
              const active = chosen?.id === tam.id;
              const disabled = tam.estoque <= 0;
              return (
                <button
                  key={tam.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedId(tam.id)}
                  className={`flex flex-col items-center border py-2.5 text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground"
                  } disabled:cursor-not-allowed disabled:opacity-35`}
                >
                  <span className="font-semibold">{tam.tamanho}</span>
                  <span className="text-[10px] opacity-80">
                    {disabled ? "Esgot." : `${tam.estoque} un`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-3">
          <button
            type="button"
            disabled={!chosen || submitting}
            onClick={() => void handleConfirm()}
            className="inline-flex w-full items-center justify-center gap-2 bg-primary px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <ShoppingCart className="h-4 w-4" />
            {submitting ? "Adicionando..." : "Adicionar ao carrinho"}
          </button>
          <Link
            to="/produto/$produtoId"
            params={{ produtoId: String(quickBuyProduct.id) }}
            onClick={closeQuickBuy}
            className="py-2 text-center font-mono text-[11px] tracking-[0.12em] uppercase text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Ver detalhes completos
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}