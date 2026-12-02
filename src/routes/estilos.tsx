import { createFileRoute, Link } from "@tanstack/react-router";
import { ESTILOS_EDITORIAIS } from "@/lib/format";

export const Route = createFileRoute("/estilos")({
  head: () => ({
    meta: [
      { title: "Qual seu estilo? — MadOutfit's" },
      {
        name: "description",
        content: "Descubra seu estilo urbano na MadOutfit's: Darkwear, Streetwear, Minimalista e Techwear.",
      },
      { property: "og:title", content: "Qual seu estilo? — MadOutfit's" },
      {
        property: "og:description",
        content: "Descubra seu estilo urbano na MadOutfit's: Darkwear, Streetwear, Minimalista e Techwear.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EstilosPage,
});

function EstilosPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <p className="eyebrow-label">Identidade urbana</p>
        <h1 className="display-title text-4xl sm:text-5xl lg:text-6xl">Qual seu estilo?</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Escolha a estética que traduz sua atitude e explore todas as peças filtradas para ela.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ESTILOS_EDITORIAIS.map((estilo) => (
          <Link
            key={estilo.slug}
            to="/produtos"
            search={{ categoria: undefined, subcategoria: estilo.slug }}
            className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden bg-surface-dark p-6 text-center"
          >
            <img
              src={estilo.imagem}
              alt={`Estilo ${estilo.nome}`}
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-dark/95 via-surface-dark/35 to-transparent transition-opacity duration-300 group-hover:from-surface-dark" />
            <div className="relative z-10 flex flex-col items-center gap-3">
              <h2 className="display-title text-3xl text-surface-dark-foreground sm:text-4xl">
                {estilo.nome}
              </h2>
              <p className="max-w-[260px] text-xs leading-relaxed text-surface-dark-foreground/85 transition-opacity duration-300">
                {estilo.descricao}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {estilo.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-surface-dark-foreground/35 bg-surface-dark/60 px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase text-surface-dark-foreground backdrop-blur-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}