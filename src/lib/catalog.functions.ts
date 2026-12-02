import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function createServerPublicClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error("Configuração do banco indisponível.");
  }
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export interface TamanhoDTO {
  id: number;
  produto_id: number;
  tamanho: string;
  estoque: number;
}

export interface CategoriaDTO {
  id: number;
  nome: string;
  slug: string;
}

export interface SubcategoriaDTO {
  id: number;
  nome: string;
  slug: string;
  categoria_id: number;
}

export interface ProdutoDTO {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
  preco_promocional: number | null;
  imagem_url: string;
  destaque: boolean;
  subcategoria_id: number;
  subcategoria_nome: string;
  subcategoria_slug: string;
  categoria_id: number;
  categoria_nome: string;
  categoria_slug: string;
  tamanhos: TamanhoDTO[];
}

export interface CatalogPayload {
  categorias: CategoriaDTO[];
  subcategorias: SubcategoriaDTO[];
  produtos: ProdutoDTO[];
}

export const getCatalogServerFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<CatalogPayload> => {
    const client = createServerPublicClient();
    const [catRes, subRes, prodRes, tamRes] = await Promise.all([
      client.from("categorias").select("id, nome, slug").order("id"),
      client.from("subcategorias").select("id, nome, slug, categoria_id").order("id"),
      client
        .from("produtos")
        .select("id, nome, descricao, preco, preco_promocional, imagem_url, destaque, subcategoria_id")
        .order("id"),
      client.from("tamanhos_produto").select("id, produto_id, tamanho, estoque").order("id"),
    ]);

    if (catRes.error) throw new Error(catRes.error.message);
    if (subRes.error) throw new Error(subRes.error.message);
    if (prodRes.error) throw new Error(prodRes.error.message);
    if (tamRes.error) throw new Error(tamRes.error.message);

    const categorias = catRes.data ?? [];
    const subcategorias = subRes.data ?? [];
    const catMap = new Map(categorias.map((c) => [c.id, c]));
    const subMap = new Map(subcategorias.map((s) => [s.id, s]));
    const tamByProd = new Map<number, TamanhoDTO[]>();
    for (const t of tamRes.data ?? []) {
      const list = tamByProd.get(t.produto_id) ?? [];
      list.push(t);
      tamByProd.set(t.produto_id, list);
    }

    const produtos: ProdutoDTO[] = (prodRes.data ?? []).map((p) => {
      const sub = subMap.get(p.subcategoria_id);
      const cat = sub ? catMap.get(sub.categoria_id) : undefined;
      return {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        preco: Number(p.preco),
        preco_promocional: p.preco_promocional != null ? Number(p.preco_promocional) : null,
        imagem_url: p.imagem_url,
        destaque: p.destaque,
        subcategoria_id: p.subcategoria_id,
        subcategoria_nome: sub?.nome ?? "",
        subcategoria_slug: sub?.slug ?? "",
        categoria_id: cat?.id ?? 0,
        categoria_nome: cat?.nome ?? "",
        categoria_slug: cat?.slug ?? "",
        tamanhos: tamByProd.get(p.id) ?? [],
      };
    });

    return { categorias, subcategorias, produtos };
  },
);

export const getProdutoByIdServerFn = createServerFn({ method: "GET" })
  .inputValidator((input: { id: number }) => input)
  .handler(async ({ data }): Promise<ProdutoDTO | null> => {
    if (!Number.isInteger(data.id) || data.id <= 0) return null;
    const client = createServerPublicClient();
    const { data: prod, error } = await client
      .from("produtos")
      .select("id, nome, descricao, preco, preco_promocional, imagem_url, destaque, subcategoria_id")
      .eq("id", data.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!prod) return null;

    const [subRes, tamRes] = await Promise.all([
      client
        .from("subcategorias")
        .select("id, nome, slug, categoria_id")
        .eq("id", prod.subcategoria_id)
        .maybeSingle(),
      client
        .from("tamanhos_produto")
        .select("id, produto_id, tamanho, estoque")
        .eq("produto_id", prod.id)
        .order("id"),
    ]);

    const sub = subRes.data;
    let cat: CategoriaDTO | null = null;
    if (sub) {
      const catRes = await client
        .from("categorias")
        .select("id, nome, slug")
        .eq("id", sub.categoria_id)
        .maybeSingle();
      cat = catRes.data;
    }

    return {
      id: prod.id,
      nome: prod.nome,
      descricao: prod.descricao,
      preco: Number(prod.preco),
      preco_promocional: prod.preco_promocional != null ? Number(prod.preco_promocional) : null,
      imagem_url: prod.imagem_url,
      destaque: prod.destaque,
      subcategoria_id: prod.subcategoria_id,
      subcategoria_nome: sub?.nome ?? "",
      subcategoria_slug: sub?.slug ?? "",
      categoria_id: cat?.id ?? 0,
      categoria_nome: cat?.nome ?? "",
      categoria_slug: cat?.slug ?? "",
      tamanhos: tamRes.data ?? [],
    };
  });