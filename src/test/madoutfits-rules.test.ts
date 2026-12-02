import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { getEffectivePrice, getTotalStock } from "@/lib/catalog";
import { formatCep, formatPhone, slugify } from "@/lib/format";

describe("MadOutfit's business rules", () => {
  it("uses promotional price only when lower than regular price", () => {
    expect(getEffectivePrice({ preco: 139.9, preco_promocional: 109.9 })).toBe(109.9);
    expect(getEffectivePrice({ preco: 99.9, preco_promocional: null })).toBe(99.9);
    expect(getEffectivePrice({ preco: 99.9, preco_promocional: 120 })).toBe(99.9);
  });

  it("sums available stock across all product sizes", () => {
    expect(
      getTotalStock({
        tamanhos: [
          { id: 1, produto_id: 1, tamanho: "P", estoque: 5 },
          { id: 2, produto_id: 1, tamanho: "M", estoque: 0 },
          { id: 3, produto_id: 1, tamanho: "G", estoque: 7 },
        ],
      }),
    ).toBe(12);
  });

  it("formats Brazilian CEP, phone numbers and category slugs", () => {
    expect(formatCep("01234567")).toBe("01234-567");
    expect(formatPhone("11987654321")).toBe("(11) 98765-4321");
    expect(slugify("Moda Feminina & Acessórios")).toBe("moda-feminina-acessorios");
  });

  it("resolves all core storefront, customer and admin routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/",
      "/produtos",
      "/moda-feminina",
      "/estilos",
      "/descubra",
      "/produto/1",
      "/carrinho",
      "/entrar",
      "/reset-password",
      "/conta",
      "/admin",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});