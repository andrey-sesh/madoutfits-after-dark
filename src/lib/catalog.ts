import { queryOptions } from "@tanstack/react-query";
import {
  getCatalogServerFn,
  getProdutoByIdServerFn,
  type ProdutoDTO,
} from "./catalog.functions";

export type {
  CatalogPayload,
  CategoriaDTO,
  ProdutoDTO,
  SubcategoriaDTO,
  TamanhoDTO,
} from "./catalog.functions";

export const catalogQueryOptions = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => getCatalogServerFn(),
  staleTime: 30_000,
});

export const produtoByIdQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ["produto", id],
    queryFn: () => getProdutoByIdServerFn({ data: { id } }),
    staleTime: 15_000,
  });

export function getEffectivePrice(produto: Pick<ProdutoDTO, "preco" | "preco_promocional">): number {
  return produto.preco_promocional != null && produto.preco_promocional < produto.preco
    ? produto.preco_promocional
    : produto.preco;
}

export function getTotalStock(produto: Pick<ProdutoDTO, "tamanhos">): number {
  return produto.tamanhos.reduce((sum, t) => sum + t.estoque, 0);
}