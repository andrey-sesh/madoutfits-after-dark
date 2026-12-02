import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import madCardAsset from "@/assets/madOutfitsCard.avif.asset.json";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: "MadOutfit's — Vista Sua Atitude" },
      {
        name: "description",
        content: "Streetwear, darkwear, minimalista, techwear e moda feminina urbana na MadOutfit's.",
      },
      { property: "og:title", content: "MadOutfit's — Vista Sua Atitude" },
      {
        property: "og:description",
        content: "Streetwear, darkwear, minimalista, techwear e moda feminina urbana na MadOutfit's.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "Erro ao carregar a vitrine."}
      </p>
    </div>
  ),
  notFoundComponent: () => <div className="p-12 text-center">Página não encontrada.</div>,
  component: HomePage,
});

function HomePage() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const destaques = data.produtos.filter((p) => p.destaque).slice(0, 5);
  const vitrine = destaques.length > 0 ? destaques : data.produtos.slice(0, 5);

  return (
    <div className="flex flex-col">
      <section className="relative flex min-h-[76vh] w-full items-center overflow-hidden bg-surface-dark lg:min-h-[84vh]">
        <img
          src="/images/hero-architecture.jpg"
          alt="Arquitetura urbana minimalista MadOutfit's"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface-dark/90 via-surface-dark/55 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
          <div className="animate-fade-up max-w-xl space-y-6">
            <h1 className="display-title text-6xl text-surface-dark-foreground sm:text-7xl lg:text-[96px]">
              <span className="block">VISTA</span>
              <span className="block text-primary">SUA</span>
              <span className="block">ATITUDE</span>
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-surface-dark-foreground/85 sm:text-base">
              Streetwear, darkwear, minimalista e techwear para quem vive a cidade sem filtro.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/estilos"
                className="inline-flex items-center justify-center bg-primary px-6 py-3.5 font-display text-sm tracking-[0.08em] uppercase text-primary-foreground transition-all duration-200 hover:opacity-90 sm:px-7"
              >
                Qual seu estilo?
              </Link>
              <Link
                to="/descubra"
                className="inline-flex items-center justify-center border border-surface-dark-foreground/70 bg-surface-dark/40 px-7 py-3.5 font-display text-sm tracking-[0.08em] uppercase text-surface-dark-foreground backdrop-blur-xs transition-all duration-200 hover:border-surface-dark-foreground hover:bg-surface-dark-foreground hover:text-surface-dark"
              >
                Descubra
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="eyebrow-label">Acabou de chegar</p>
            <h2 className="display-title text-4xl text-foreground sm:text-5xl">
              Novos lançamentos
            </h2>
          </div>
          <Link
            to="/produtos"
            search={{ categoria: undefined, subcategoria: undefined }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-primary"
          >
            Ver todos →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {vitrine.map((produto) => (
            <ProductCard key={produto.id} produto={produto} />
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-10 lg:pb-24">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-7">
          <Link
            to="/moda-feminina"
            className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden bg-surface-dark p-7 sm:min-h-[420px] sm:p-10"
          >
            <img
              src="/images/banner-feminina.jpg"
              alt="Moda Feminina MadOutfit's"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-dark/85 via-surface-dark/25 to-transparent" />
            <div className="relative z-10 space-y-2">
              <p className="text-xs font-medium text-primary sm:text-sm">
                Para mulheres cheias de personalidade
              </p>
              <h2 className="display-title text-4xl text-surface-dark-foreground sm:text-5xl">
                Moda feminina
              </h2>
              <span className="inline-flex items-center gap-1.5 border-b-2 border-primary pb-0.5 pt-2 text-sm font-medium text-surface-dark-foreground transition-transform duration-200 group-hover:translate-x-1">
                Explorar →
              </span>
            </div>
          </Link>

          <Link
            to="/produtos"
            search={{ categoria: undefined, subcategoria: undefined }}
            className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden bg-surface-dark p-7 sm:min-h-[420px] sm:p-10"
          >
            <img
              src={madCardAsset.url}
              alt="Selecionados pela MadOutfit's"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-dark/85 via-surface-dark/20 to-transparent" />
            <div className="relative z-10 space-y-2">
              <p className="text-xs font-medium text-promo-gold sm:text-sm">
                Selecionados pela MadOutfit&apos;s
              </p>
              <h2 className="display-title text-4xl text-surface-dark-foreground sm:text-5xl">
                Mad Outfit&apos;s
              </h2>
              <span className="inline-flex items-center gap-1.5 border-b-2 border-primary pb-0.5 pt-2 text-sm font-medium text-surface-dark-foreground transition-transform duration-200 group-hover:translate-x-1">
                Explorar →
              </span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
