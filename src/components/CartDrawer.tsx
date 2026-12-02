import { useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart-context";
import { formatBRL } from "@/lib/format";

export function CartDrawer() {
  const { items, total, itemCount, drawerOpen, setDrawerOpen, updateQuantity, removeItem } =
    useCart();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (pathname === "/carrinho" && drawerOpen) {
      setDrawerOpen(false);
    }
  }, [drawerOpen, pathname, setDrawerOpen]);

  return (
    <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent className="flex w-full flex-col border-l border-border bg-background p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle className="flex items-center gap-2 font-display text-2xl tracking-wide uppercase">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Carrinho ({itemCount})
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-muted-foreground/50" strokeWidth={1.4} />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Seu carrinho está vazio</p>
              <p className="text-xs text-muted-foreground">
                Explore nossos lançamentos e adicione suas peças favoritas.
              </p>
            </div>
            <Link
              to="/produtos"
              search={{ categoria: undefined, subcategoria: undefined }}
              onClick={() => setDrawerOpen(false)}
              className="bg-primary px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground transition-opacity hover:opacity-90"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-border overflow-y-auto px-6">
              {items.map((item) => (
                <div key={item.tamanhoProdutoId} className="flex gap-4 py-4">
                  <img
                    src={item.imagemUrl}
                    alt={item.nome}
                    className="h-20 w-16 shrink-0 bg-surface-dark object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{item.nome}</p>
                        <p className="font-mono text-[11px] uppercase text-muted-foreground">
                          Tamanho: {item.tamanho}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeItem(item.tamanhoProdutoId)}
                        className="p-1 text-muted-foreground transition-colors hover:text-primary"
                        aria-label={`Remover ${item.nome}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-border">
                        <button
                          type="button"
                          onClick={() => void updateQuantity(item.tamanhoProdutoId, item.quantidade - 1)}
                          className="flex h-7 w-7 items-center justify-center text-foreground transition-colors hover:bg-muted"
                          aria-label="Diminuir quantidade"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium">{item.quantidade}</span>
                        <button
                          type="button"
                          disabled={item.quantidade >= item.estoqueDisponivel}
                          onClick={() => void updateQuantity(item.tamanhoProdutoId, item.quantidade + 1)}
                          className="flex h-7 w-7 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                          aria-label="Aumentar quantidade"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        {formatBRL(item.precoUnit * item.quantidade)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4 border-t border-border bg-muted/30 px-6 py-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.14em] uppercase text-muted-foreground">
                  Total estimado
                </span>
                <span className="font-display text-2xl text-foreground">{formatBRL(total)}</span>
              </div>
              <Link
                to="/carrinho"
                onClick={() => setDrawerOpen(false)}
                className="flex w-full items-center justify-center bg-primary px-6 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-primary-foreground transition-opacity hover:opacity-90"
              >
                Finalizar pedido →
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}