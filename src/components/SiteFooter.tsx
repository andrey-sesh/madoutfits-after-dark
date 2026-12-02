import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";

export function SiteFooter() {
  const { user, isAdmin } = useAuth();

  return (
    <footer className="border-t border-border bg-surface-footer text-foreground">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div className="space-y-3">
          <h3 className="display-title text-2xl">MADOUTFIT&apos;S</h3>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Moda urbana para quem não segue tendências. Streetwear, darkwear, minimalista e
            techwear.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-mono text-xs font-semibold tracking-[0.18em] uppercase text-foreground">
            Loja
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link
                to="/produtos"
                search={{ categoria: undefined, subcategoria: undefined }}
                className="transition-colors hover:text-primary"
              >
                Produtos
              </Link>
            </li>
            <li>
              <Link to="/estilos" className="transition-colors hover:text-primary">
                Qual seu estilo?
              </Link>
            </li>
            <li>
              <Link to="/descubra" className="transition-colors hover:text-primary">
                Descubra
              </Link>
            </li>
            <li>
              <Link to="/moda-feminina" className="transition-colors hover:text-primary">
                Moda Feminina
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-mono text-xs font-semibold tracking-[0.18em] uppercase text-foreground">
            Cliente
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to={user ? "/conta" : "/entrar"} className="transition-colors hover:text-primary">
                {user ? "Meu Painel" : "Entrar / Cadastrar"}
              </Link>
            </li>
            <li>
              <Link to="/carrinho" className="transition-colors hover:text-primary">
                Carrinho &amp; Checkout
              </Link>
            </li>
            {isAdmin && (
              <li>
                <Link to="/admin" className="font-medium text-primary hover:underline">
                  Painel Administrativo
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-mono text-xs font-semibold tracking-[0.18em] uppercase text-foreground">
            Categorias
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link
                to="/produtos"
                search={{ categoria: "camisas", subcategoria: undefined }}
                className="transition-colors hover:text-primary"
              >
                Camisas
              </Link>
            </li>
            <li>
              <Link
                to="/produtos"
                search={{ categoria: "calcas", subcategoria: undefined }}
                className="transition-colors hover:text-primary"
              >
                Calças
              </Link>
            </li>
            <li>
              <Link
                to="/produtos"
                search={{ categoria: "acessorios", subcategoria: undefined }}
                className="transition-colors hover:text-primary"
              >
                Acessórios
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/80 px-6 py-5 text-center text-xs text-muted-foreground lg:px-10">
        © {new Date().getFullYear()} MadOutfit&apos;s — Todos os direitos reservados.
      </div>
    </footer>
  );
}