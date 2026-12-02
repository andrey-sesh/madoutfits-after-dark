import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/moda-feminina")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: "Moda Feminina — MadOutfit's" },
      {
        name: "description",
        content: "Calças, camisas, acessórios e vestidos urbanos selecionados pela MadOutfit's.",
      },
      { property: "og:title", content: "Moda Feminina — MadOutfit's" },
      {
        property: "og:description",
        content: "Calças, camisas, acessórios e vestidos urbanos selecionados pela MadOutfit's.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-destructive">
      {error instanceof Error ? error.message : "Erro ao carregar Moda Feminina."}
    </div>
  ),
  notFoundComponent: () => <div className="p-12 text-center">Seção não encontrada.</div>,
  component: ModaFemininaPage,
});

function ModaFemininaPage() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const [selectedTipo, setSelectedTipo] = useState<string>("todos");

  const femCat = data.categorias.find((c) => c.slug === "moda-feminina");
  const tipos = femCat
    ? data.subcategorias.filter((s) => s.categoria_id === femCat.id)
    : [];
  const produtosFem = data.produtos.filter((p) => p.categoria_slug === "moda-feminina");
  const filtered =
    selectedTipo === "todos"
      ? produtosFem
      : produtosFem.filter((p) => p.subcategoria_slug === selectedTipo);

  return (
    <div className="flex flex-col">
      <section className="relative flex min-h-[280px] items-end overflow-hidden bg-surface-dark sm:min-h-[340px]">
        <img
          src="/images/banner-feminina.jpg"
          alt="Editorial Moda Feminina MadOutfit's"
          className="absolute inset-0 h-full w-full object-cover object-top opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-dark/90 via-surface-dark/35 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-8 lg:px-10">
          <p className="eyebrow-label mb-2">Para mulheres cheias de personalidade</p>
          <h1 className="display-title text-5xl text-surface-dark-foreground sm:text-6xl">
            Moda feminina
          </h1>
          <p className="mt-2 max-w-lg text-sm text-surface-dark-foreground/85">
            Peças selecionadas sem rótulos de estilo: calças, camisas, acessórios e vestidos.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-border pb-6">
          <button
            type="button"
            onClick={() => setSelectedTipo("todos")}
            className={`border px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
              selectedTipo === "todos"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-foreground"
            }`}
          >
            Todos ({produtosFem.length})
          </button>
          {tipos.map((tipo) => (
            <button
              key={tipo.id}
              type="button"
              onClick={() => setSelectedTipo(tipo.slug)}
              className={`border px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                selectedTipo === tipo.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-foreground"
              }`}
            >
              {tipo.nome}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="border border-border bg-card p-12 text-center text-sm text-muted-foreground">
            Nenhum produto disponível nesta seleção no momento.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {filtered.map((produto) => (
              <ProductCard key={produto.id} produto={produto} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}