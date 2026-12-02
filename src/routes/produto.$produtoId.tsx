import { useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { catalogQueryOptions, getEffectivePrice, produtoByIdQueryOptions } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/produto/$produtoId")({
  loader: async ({ params, context }) => {
    const id = Number(params.produtoId);
    if (!Number.isInteger(id) || id <= 0) throw notFound();
    const [produto] = await Promise.all([
      context.queryClient.ensureQueryData(produtoByIdQueryOptions(id)),
      context.queryClient.ensureQueryData(catalogQueryOptions),
    ]);
    if (!produto) throw notFound();
    return { produtoId: id, nome: produto.nome, descricao: produto.descricao };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.nome} — MadOutfit's` : "Produto — MadOutfit's" },
      {
        name: "description",
        content: loaderData?.descricao ?? "Detalhes da peça MadOutfit's.",
      },
      { property: "og:title", content: loaderData ? `${loaderData.nome} — MadOutfit's` : "MadOutfit's" },
      { property: "og:description", content: loaderData?.descricao ?? "Detalhes da peça MadOutfit's." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-destructive">
      {error instanceof Error ? error.message : "Erro ao carregar produto."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="display-title text-4xl">Produto não encontrado</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Esta peça pode ter sido removida do catálogo.
      </p>
      <Link
        to="/produtos"
        search={{ categoria: undefined, subcategoria: undefined }}
        className="mt-6 inline-block bg-primary px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
      >
        Voltar ao catálogo
      </Link>
    </div>
  ),
  component: ProdutoDetalhePage,
});

function ProdutoDetalhePage() {
  const { produtoId } = Route.useParams();
  const id = Number(produtoId);
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { data: produto } = useSuspenseQuery(produtoByIdQueryOptions(id));
  const { data: catalog } = useSuspenseQuery(catalogQueryOptions);

  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [quantidade, setQuantidade] = useState(1);
  const [adding, setAdding] = useState(false);

  if (!produto) return null;

  const availableSizes = produto.tamanhos.filter((t) => t.estoque > 0);
  const chosenSize =
    produto.tamanhos.find((t) => t.id === selectedSizeId && t.estoque > 0) ??
    availableSizes[0] ??
    null;

  const effectivePrice = getEffectivePrice(produto);
  const hasDiscount =
    produto.preco_promocional != null && produto.preco_promocional < produto.preco;
  const maxQty = chosenSize?.estoque ?? 1;
  const clampedQty = Math.min(quantidade, Math.max(1, maxQty));

  const related = catalog.produtos
    .filter((p) => p.id !== produto.id && p.categoria_id === produto.categoria_id)
    .slice(0, 4);

  async function handleAdd(goToCart: boolean) {
    if (!produto || !chosenSize) return;
    setAdding(true);
    const ok = await addItem(produto, chosenSize, clampedQty);
    setAdding(false);
    if (ok && goToCart) {
      void navigate({ to: "/carrinho" });
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.12em] uppercase text-muted-foreground">
        {produto.categoria_slug === "moda-feminina" ? (
          <Link
            to="/moda-feminina"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {produto.categoria_nome}
          </Link>
        ) : (
          <Link
            to="/produtos"
            search={{ categoria: produto.categoria_slug, subcategoria: undefined }}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {produto.categoria_nome}
          </Link>
        )}
        <span>/</span>
        <span className="text-foreground">{produto.subcategoria_nome}</span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden border border-border bg-surface-dark">
            <img
              src={produto.imagem_url}
              alt={produto.nome}
              className="aspect-square w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 lg:col-span-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="eyebrow-label">
                {produto.categoria_nome} · {produto.subcategoria_nome}
              </p>
              <h1 className="display-title text-4xl sm:text-5xl">{produto.nome}</h1>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl text-primary sm:text-4xl">
                {formatBRL(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-base text-muted-foreground line-through">
                  {formatBRL(produto.preco)}
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {produto.descricao}
            </p>

            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.14em] uppercase text-foreground">
                  Tamanho &amp; Estoque
                </span>
                {chosenSize && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {chosenSize.estoque} unidade(s) disponível(is)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {produto.tamanhos.map((tam) => {
                  const active = chosenSize?.id === tam.id;
                  const disabled = tam.estoque <= 0;
                  return (
                    <button
                      key={tam.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSizeId(tam.id);
                        setQuantidade(1);
                      }}
                      className={`flex flex-col items-center border py-3 text-xs transition-all ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-foreground"
                      } disabled:cursor-not-allowed disabled:opacity-35`}
                    >
                      <span className="font-semibold">{tam.tamanho}</span>
                      <span className="mt-0.5 text-[10px] opacity-80">
                        {disabled ? "Esgotado" : `${tam.estoque} un`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {chosenSize && (
              <div className="space-y-2">
                <span className="font-mono text-xs tracking-[0.14em] uppercase text-foreground">
                  Quantidade
                </span>
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                      className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-muted"
                      aria-label="Diminuir quantidade"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-semibold">{clampedQty}</span>
                    <button
                      type="button"
                      disabled={clampedQty >= maxQty}
                      onClick={() => setQuantidade((q) => Math.min(maxQty, q + 1))}
                      className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-muted disabled:opacity-35"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Subtotal: <strong className="text-foreground">{formatBRL(effectivePrice * clampedQty)}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 pt-4 sm:flex-row">
            <button
              type="button"
              disabled={!chosenSize || adding}
              onClick={() => void handleAdd(false)}
              className="inline-flex flex-1 items-center justify-center gap-2 bg-primary px-6 py-4 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              <ShoppingCart className="h-4 w-4" />
              {!chosenSize ? "Produto esgotado" : adding ? "Adicionando..." : "Adicionar ao carrinho"}
            </button>
            <button
              type="button"
              disabled={!chosenSize || adding}
              onClick={() => void handleAdd(true)}
              className="inline-flex items-center justify-center border border-foreground px-6 py-4 text-xs font-semibold tracking-[0.14em] uppercase text-foreground transition-colors hover:bg-foreground hover:text-background disabled:opacity-45"
            >
              Comprar agora
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="mb-6 space-y-1">
            <p className="eyebrow-label">Combine o visual</p>
            <h2 className="display-title text-3xl sm:text-4xl">Você também pode curtir</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} produto={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}