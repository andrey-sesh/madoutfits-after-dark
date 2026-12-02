import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, ShieldCheck, ShoppingCart, User, X } from "lucide-react";
import { MadLogo } from "./MadLogo";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";

type NavKey = "produtos" | "estilos" | "descubra";

const CASCADE_ITEMS = [
  { label: "Camisas", to: "/produtos" as const, search: { categoria: "camisas", subcategoria: undefined } },
  { label: "Calças", to: "/produtos" as const, search: { categoria: "calcas", subcategoria: undefined } },
  { label: "Acessórios", to: "/produtos" as const, search: { categoria: "acessorios", subcategoria: undefined } },
  { label: "Moda feminina", to: "/moda-feminina" as const, search: undefined },
];

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, isAdmin } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();

  const [hoveredKey, setHoveredKey] = useState<NavKey | null>(null);
  const [cascadeOpen, setCascadeOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileProductsOpen, setMobileProductsOpen] = useState(true);
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const navRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<NavKey, HTMLDivElement | null>>({
    produtos: null,
    estilos: null,
    descubra: null,
  });

  const activeKey: NavKey | null =
    pathname.startsWith("/produtos") ||
    pathname.startsWith("/moda-feminina") ||
    pathname.startsWith("/produto")
      ? "produtos"
      : pathname.startsWith("/estilos")
        ? "estilos"
        : pathname.startsWith("/descubra")
          ? "descubra"
          : null;

  const targetKey = hoveredKey ?? activeKey;

  const syncIndicator = useCallback(() => {
    if (!targetKey) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const el = itemRefs.current[targetKey];
    const parent = navRef.current;
    if (!el || !parent) return;
    const parentRect = parent.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setIndicator({
      left: rect.left - parentRect.left,
      width: rect.width,
      visible: true,
    });
  }, [targetKey]);

  useEffect(() => {
    syncIndicator();
    window.addEventListener("resize", syncIndicator);
    return () => window.removeEventListener("resize", syncIndicator);
  }, [syncIndicator]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setCascadeOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:h-[74px] lg:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center text-foreground transition-colors hover:text-primary md:hidden"
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link
            to="/"
            className="inline-flex items-center text-foreground transition-opacity hover:opacity-80"
            aria-label="MadOutfit's início"
          >
            <MadLogo className="h-9 w-auto sm:h-11" />
          </Link>
        </div>

        <nav
          ref={navRef}
          onMouseLeave={() => {
            setHoveredKey(null);
            setCascadeOpen(false);
          }}
          className="relative hidden h-full items-center gap-8 md:flex lg:gap-11"
          aria-label="Navegação principal"
        >
          <div
            ref={(el) => {
              itemRefs.current.produtos = el;
            }}
            onMouseEnter={() => {
              setHoveredKey("produtos");
              setCascadeOpen(true);
            }}
            className="relative flex h-full items-center"
          >
            <Link
              to="/produtos"
              search={{ categoria: undefined, subcategoria: undefined }}
              className="inline-flex items-center gap-1.5 py-2 text-xs font-medium tracking-[0.14em] uppercase text-foreground transition-colors hover:text-primary lg:text-[13px]"
            >
              Produtos
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${cascadeOpen ? "rotate-180 text-primary" : ""}`}
              />
            </Link>

            {cascadeOpen && (
              <div
                className="absolute top-full left-1/2 z-50 w-60 -translate-x-1/2 border border-border bg-background pt-1 shadow-xl"
                onMouseEnter={() => {
                  setHoveredKey("produtos");
                  setCascadeOpen(true);
                }}
              >
                <ul className="divide-y divide-border/60 py-1">
                  {CASCADE_ITEMS.map((item, idx) => (
                    <li
                      key={item.label}
                      className="animate-cascade-item"
                      style={{ animationDelay: `${idx * 55}ms` }}
                    >
                      {item.to === "/moda-feminina" ? (
                        <Link
                          to="/moda-feminina"
                          onClick={() => setCascadeOpen(false)}
                          className="group flex items-center justify-between px-5 py-3 text-xs font-medium tracking-[0.12em] uppercase text-foreground transition-colors hover:bg-accent hover:text-primary"
                        >
                          <span>{item.label}</span>
                          <span className="text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary">
                            →
                          </span>
                        </Link>
                      ) : (
                        <Link
                          to="/produtos"
                          search={item.search}
                          onClick={() => setCascadeOpen(false)}
                          className="group flex items-center justify-between px-5 py-3 text-xs font-medium tracking-[0.12em] uppercase text-foreground transition-colors hover:bg-accent hover:text-primary"
                        >
                          <span>{item.label}</span>
                          <span className="text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary">
                            →
                          </span>
                        </Link>
                      )}
                    </li>
                  ))}
                  <li
                    className="animate-cascade-item"
                    style={{ animationDelay: `${CASCADE_ITEMS.length * 55}ms` }}
                  >
                    <Link
                      to="/produtos"
                      search={{ categoria: undefined, subcategoria: undefined }}
                      onClick={() => setCascadeOpen(false)}
                      className="flex items-center justify-between bg-muted/60 px-5 py-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      <span>Ver catálogo completo</span>
                      <span>→</span>
                    </Link>
                  </li>
                </ul>
              </div>
            )}
          </div>

          <div
            ref={(el) => {
              itemRefs.current.estilos = el;
            }}
            onMouseEnter={() => {
              setHoveredKey("estilos");
              setCascadeOpen(false);
            }}
            className="flex h-full items-center"
          >
            <Link
              to="/estilos"
              className="py-2 text-xs font-medium tracking-[0.14em] uppercase text-foreground transition-colors hover:text-primary lg:text-[13px]"
            >
              Qual seu estilo?
            </Link>
          </div>

          <div
            ref={(el) => {
              itemRefs.current.descubra = el;
            }}
            onMouseEnter={() => {
              setHoveredKey("descubra");
              setCascadeOpen(false);
            }}
            className="flex h-full items-center"
          >
            <Link
              to="/descubra"
              className="py-2 text-xs font-medium tracking-[0.14em] uppercase text-foreground transition-colors hover:text-primary lg:text-[13px]"
            >
              Descubra
            </Link>
          </div>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] bg-primary transition-all duration-300 ease-out"
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`,
              opacity: indicator.visible ? 1 : 0,
            }}
          />
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex h-10 items-center gap-1.5 border border-primary/30 bg-accent px-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              title="Painel Administrativo"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          <Link
            to={user ? "/conta" : "/entrar"}
            className="inline-flex h-10 w-10 items-center justify-center text-foreground transition-colors hover:text-primary"
            aria-label={user ? "Minha conta" : "Entrar ou cadastrar"}
          >
            <User className="h-5 w-5" strokeWidth={1.8} />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-10 w-10 items-center justify-center text-foreground transition-colors hover:text-primary"
            aria-label="Abrir carrinho"
          >
            <ShoppingCart className="h-5 w-5" strokeWidth={1.8} />
            {itemCount > 0 && (
              <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col divide-y divide-border/70">
            <div className="py-2">
              <button
                type="button"
                onClick={() => setMobileProductsOpen((v) => !v)}
                className="flex w-full items-center justify-between py-2 text-xs font-semibold tracking-[0.14em] uppercase text-foreground"
              >
                <span>Produtos</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${mobileProductsOpen ? "rotate-180 text-primary" : ""}`}
                />
              </button>
              {mobileProductsOpen && (
                <ul className="mt-1 space-y-1 border-l-2 border-primary/40 pl-4">
                  {CASCADE_ITEMS.map((item, idx) => (
                    <li
                      key={item.label}
                      className="animate-cascade-item"
                      style={{ animationDelay: `${idx * 45}ms` }}
                    >
                      {item.to === "/moda-feminina" ? (
                        <Link
                          to="/moda-feminina"
                          className="block py-2 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <Link
                          to="/produtos"
                          search={item.search}
                          className="block py-2 text-xs font-medium tracking-[0.1em] uppercase text-muted-foreground hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/produtos"
                      search={{ categoria: undefined, subcategoria: undefined }}
                      className="block py-2 text-xs font-semibold tracking-[0.1em] uppercase text-primary"
                    >
                      Ver todos →
                    </Link>
                  </li>
                </ul>
              )}
            </div>
            <Link
              to="/estilos"
              className="py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-foreground hover:text-primary"
            >
              Qual seu estilo?
            </Link>
            <Link
              to="/descubra"
              className="py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-foreground hover:text-primary"
            >
              Descubra
            </Link>
            <Link
              to={user ? "/conta" : "/entrar"}
              className="py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-foreground hover:text-primary"
            >
              {user ? "Minha Conta" : "Entrar / Cadastrar"}
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-primary"
              >
                Painel Administrativo
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}