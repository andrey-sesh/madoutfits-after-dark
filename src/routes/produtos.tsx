import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

interface ProdutosSearch {
  categoria?: string | undefined;
  subcategoria?: string | undefined;
}

export const Route = createFileRoute("/produtos")({
  validateSearch: (search: Record<string, unknown>): ProdutosSearch => ({
    categoria: typeof search["categoria"] === "string" && search["categoria"] ? search["categoria"] : undefined,
    subcategoria:
      typeof search["subcategoria"] === "string" && search["subcategoria"]
        ? search["subcategoria"]
        : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: "Produtos — MadOutfit's" },
      {
        name: "description",
        content: "Explore camisas, calças, acessórios e moda feminina com filtros por categoria e estilo.",
      },
      { property: "og:title", content: "Produtos — MadOutfit's" },
      {
        property: "og:description",
        content: "Explore camisas, calças, acessórios e moda feminina com filtros por categoria e estilo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-destructive">
      {error instanceof Error ? error.message : "Não foi possível carregar os produtos."}
    </div>
  ),
  notFoundComponent: () => <div className="p-12 text-center">Catálogo não encontrado.</div>,
  component: ProdutosPage,
});

function ProdutosPage() {
  const { categoria, subcategoria } = Route.useSearch();
  const navigate = useNavigate({ from: "/produtos" });
  const { data } = useSuspenseQuery(catalogQueryOptions);

  const selectedCategory = data.categorias.find((c) => c.slug === categoria) ?? null;

  const availableSubcategories = selectedCategory
    ? data.subcategorias.filter((s) => s.categoria_id === selectedCategory.id)
    : Array.from(
        new Map(
          data.subcategorias
            .filter((s) => ["streetwear", "darkwear", "minimalista", "techwear"].includes(s.slug))
            .map((s) => [s.slug, s]),
        ).values(),
      );

  const filteredProducts = data.produtos.filter((p) => {
    if (categoria && p.categoria_slug !== categoria) return false;
    if (subcategoria && p.subcategoria_slug !== subcategoria) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="space-y-2 border-b border-border pb-6">
        <p className="eyebrow-label">Catálogo completo</p>
        <h1 className="display-title text-4xl sm:text-5xl lg:text-6xl">
          {selectedCategory ? selectedCategory.nome : "Todos os produtos"}
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Filtre por categoria e estilo para encontrar peças que combinam com a sua identidade.
        </p>
      </div>

      <div className="space-y-4 py-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
            Categoria:
          </span>
          <button
            type="button"
            onClick={() =>
              void navigate({ search: { categoria: undefined, subcategoria: undefined } })
            }
            className={`border px-3.5 py-2 text-xs font-medium tracking-[0.1em] uppercase transition-colors ${
              !categoria
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-foreground"
            }`}
          >
            Todas
          </button>
          {data.categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                void navigate({ search: { categoria: cat.slug, subcategoria: undefined } })
              }
              className={`border px-3.5 py-2 text-xs font-medium tracking-[0.1em] uppercase transition-colors ${
                categoria === cat.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-foreground"
              }`}
            >
              {cat.nome}
            </button>
          ))}
        </div>

        {availableSubcategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
              {selectedCategory?.slug === "moda-feminina" ? "Tipo de peça:" : "Estilo / Subcategoria:"}
            </span>
            <button
              type="button"
              onClick={() =>
                void navigate({ search: (prev) => ({ ...prev, subcategoria: undefined }) })
              }
              className={`border px-3 py-1.5 font-mono text-[11px] tracking-[0.1em] uppercase transition-colors ${
                !subcategoria
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground"
              }`}
            >
              Todos
            </button>
            {availableSubcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() =>
                  void navigate({ search: (prev) => ({ ...prev, subcategoria: sub.slug }) })
                }
                className={`border px-3 py-1.5 font-mono text-[11px] tracking-[0.1em] uppercase transition-colors ${
                  subcategoria === sub.slug
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                {sub.nome}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="border border-border bg-card px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            Nenhum produto encontrado para essa combinação.
          </p>
          <button
            type="button"
            onClick={() =>
              void navigate({ search: { categoria: undefined, subcategoria: undefined } })
            }
            className="mt-4 bg-primary px-5 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {filteredProducts.map((produto) => (
            <ProductCard key={produto.id} produto={produto} />
          ))}
        </div>
      )}
    </div>
  );
}