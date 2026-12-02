import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/descubra")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: "Descubra Ofertas & Descontos — MadOutfit's" },
      {
        name: "description",
        content: "Explore ofertas e descontos imperdíveis e vista o melhor de MadOutfit's.",
      },
      { property: "og:title", content: "Descubra Ofertas & Descontos — MadOutfit's" },
      {
        property: "og:description",
        content: "Explore ofertas e descontos imperdíveis e vista o melhor de MadOutfit's.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-destructive">
      {error instanceof Error ? error.message : "Erro ao carregar ofertas."}
    </div>
  ),
  notFoundComponent: () => <div className="p-12 text-center">Página não encontrada.</div>,
  component: DescubraPage,
});

function DescubraPage() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const ofertas = data.produtos.filter(
    (p) => p.preco_promocional != null && p.preco_promocional < p.preco,
  );
  const restantes = data.produtos.filter(
    (p) => !(p.preco_promocional != null && p.preco_promocional < p.preco),
  );
  const lista = [...ofertas, ...restantes];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="mb-10 space-y-2 border-b border-border pb-8">
        <p className="eyebrow-label">Ofertas &amp; desconto</p>
        <h1 className="display-title text-5xl sm:text-6xl">Descubra</h1>
        <p className="max-w-lg text-sm text-muted-foreground">
          Explore ofertas e descontos imperdíveis e vista o melhor de MadOutfit&apos;s.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
        {lista.map((produto) => (
          <ProductCard key={produto.id} produto={produto} />
        ))}
      </div>
    </div>
  );
}