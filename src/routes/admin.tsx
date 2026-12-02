import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminCategoriesTab } from "@/components/admin/AdminCategoriesTab";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";

type AdminTab = "produtos" | "categorias" | "pedidos";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Administrativo — MadOutfit's" },
      { name: "description", content: "Gerenciamento de produtos, categorias, estoque e pedidos." },
      { property: "og:title", content: "Painel Administrativo — MadOutfit's" },
      {
        property: "og:description",
        content: "Gerenciamento de produtos, categorias, estoque e pedidos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("produtos");

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-20 text-sm text-muted-foreground">
        Verificando permissões...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="space-y-4 border border-border bg-card p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-primary" />
          <h1 className="display-title text-3xl">Acesso restrito</h1>
          <p className="text-sm text-muted-foreground">
            Esta área é exclusiva para administradores da MadOutfit&apos;s.
          </p>
          <Link
            to={user ? "/conta" : "/entrar"}
            className="inline-block bg-primary px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
          >
            {user ? "Voltar para minha conta" : "Entrar com conta admin"}
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "produtos", label: "Produtos & Estoque" },
    { id: "categorias", label: "Categorias & Subcategorias" },
    { id: "pedidos", label: "Pedidos" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="border-b border-border pb-6">
        <p className="eyebrow-label mb-2">Gestão da loja</p>
        <h1 className="display-title text-4xl sm:text-5xl">Painel administrativo</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gerencie catálogo, variações de tamanho e estoque, categorias e status dos pedidos.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-border pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border px-4 py-2.5 font-mono text-xs tracking-[0.12em] uppercase transition-colors ${
              activeTab === tab.id
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {activeTab === "produtos" && <AdminProductsTab />}
        {activeTab === "categorias" && <AdminCategoriesTab />}
        {activeTab === "pedidos" && <AdminOrdersTab />}
      </div>
    </div>
  );
}