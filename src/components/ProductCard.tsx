import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { getEffectivePrice, getTotalStock, type ProdutoDTO } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";
import { useCart } from "@/lib/cart-context";

export function ProductCard({ produto }: { produto: ProdutoDTO }) {
  const { openQuickBuy } = useCart();
  const effectivePrice = getEffectivePrice(produto);
  const hasDiscount =
    produto.preco_promocional != null && produto.preco_promocional < produto.preco;
  const totalStock = getTotalStock(produto);

  return (
    <article className="group flex flex-col border border-border bg-card transition-colors duration-300 hover:border-foreground/30">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-dark">
        <Link
          to="/produto/$produtoId"
          params={{ produtoId: String(produto.id) }}
          className="block h-full w-full"
        >
          <img
            src={produto.imagem_url}
            alt={produto.nome}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {hasDiscount && (
          <span className="pointer-events-none absolute top-3 left-3 bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-primary-foreground">
            Oferta
          </span>
        )}

        {totalStock === 0 && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-surface-dark/85 py-2 text-center font-mono text-[11px] tracking-[0.16em] uppercase text-surface-dark-foreground">
            Esgotado
          </span>
        )}

        {totalStock > 0 && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center transition-all duration-300 ease-out md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openQuickBuy(produto);
              }}
              className="pointer-events-auto inline-flex w-full items-center justify-center gap-2 border border-border/70 bg-background/95 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-foreground shadow-md backdrop-blur-xs transition-all duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Comprar</span>
            </button>
          </div>
        )}
      </div>

      <Link
        to="/produto/$produtoId"
        params={{ produtoId: String(produto.id) }}
        className="flex flex-1 flex-col justify-between gap-1.5 p-3.5 sm:p-4"
      >
        <div className="space-y-1">
          <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
            {produto.categoria_nome} · {produto.subcategoria_nome}
          </p>
          <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
            {produto.nome}
          </h3>
        </div>
        <div className="flex items-baseline gap-2 pt-1">
          <span className="text-sm font-semibold text-primary">{formatBRL(effectivePrice)}</span>
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              {formatBRL(produto.preco)}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}