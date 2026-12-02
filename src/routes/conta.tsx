import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { OrdersTab } from "@/components/account/OrdersTab";
import { AddressesTab } from "@/components/account/AddressesTab";
import { ProfileTab } from "@/components/account/ProfileTab";

type AccountTab = "pedidos" | "enderecos" | "dados";

export const Route = createFileRoute("/conta")({
  validateSearch: (search: Record<string, unknown>): { aba?: AccountTab | undefined } => {
    const raw = search["aba"];
    if (raw === "pedidos" || raw === "enderecos" || raw === "dados") return { aba: raw };
    return { aba: undefined };
  },
  head: () => ({
    meta: [
      { title: "Painel do Cliente — MadOutfit's" },
      { name: "description", content: "Gerencie seus pedidos, dados cadastrais e endereços de entrega." },
      { property: "og:title", content: "Painel do Cliente — MadOutfit's" },
      {
        property: "og:description",
        content: "Gerencie seus pedidos, dados cadastrais e endereços de entrega.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContaPage,
});

function ContaPage() {
  const { aba } = Route.useSearch();
  const activeTab: AccountTab = aba ?? "pedidos";
  const navigate = useNavigate({ from: "/conta" });
  const { user, profile, isAdmin, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      void navigate({ to: "/entrar", search: { next: "/conta" } });
    }
  }, [loading, navigate, user]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-20 text-sm text-muted-foreground">
        Carregando painel do cliente...
      </div>
    );
  }

  if (!user) return null;

  const firstName = (profile?.nome ?? user.email?.split("@")[0] ?? "Cliente").toUpperCase();

  const tabs: { id: AccountTab; label: string }[] = [
    { id: "pedidos", label: "Meus pedidos" },
    { id: "enderecos", label: "Endereços" },
    { id: "dados", label: "Meus dados" },
  ];

  async function handleSignOut() {
    await signOut();
    void navigate({ to: "/" });
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="border-b border-border pb-8">
        <p className="eyebrow-label mb-2">Painel do cliente</p>
        <h1 className="display-title text-4xl sm:text-5xl lg:text-6xl">Olá, {firstName}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gerencie seus pedidos, dados cadastrais e endereços de entrega em um só lugar.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:col-span-3">
          <nav className="flex flex-col gap-1" aria-label="Menu da conta">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => void navigate({ search: { aba: tab.id } })}
                  className={`w-full px-4 py-3.5 text-left font-mono text-xs tracking-[0.14em] uppercase transition-colors ${
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}

            {isAdmin && (
              <Link
                to="/admin"
                className="mt-2 w-full border border-primary/40 bg-accent px-4 py-3.5 text-left font-mono text-xs font-semibold tracking-[0.14em] uppercase text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Painel Administrativo →
              </Link>
            )}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-4 w-full px-4 py-3 text-left font-mono text-xs tracking-[0.14em] uppercase text-primary transition-opacity hover:opacity-75"
            >
              Sair da conta
            </button>
          </nav>
        </aside>

        <section className="lg:col-span-9">
          {activeTab === "pedidos" && <OrdersTab />}
          {activeTab === "enderecos" && <AddressesTab />}
          {activeTab === "dados" && <ProfileTab />}
        </section>
      </div>
    </div>
  );
}