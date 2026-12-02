import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { catalogQueryOptions, type ProdutoDTO } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";

interface ProductFormState {
  nome: string;
  descricao: string;
  preco: string;
  preco_promocional: string;
  imagem_url: string;
  subcategoria_id: string;
  destaque: boolean;
}

const EMPTY_PRODUCT: ProductFormState = {
  nome: "",
  descricao: "",
  preco: "",
  preco_promocional: "",
  imagem_url: "/images/products/camisa-minimalista.jpg",
  subcategoria_id: "",
  destaque: false,
};

export function AdminProductsTab() {
  const queryClient = useQueryClient();
  const { data: catalog, isLoading } = useQuery(catalogQueryOptions);

  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);

  const [openSizesProdId, setOpenSizesProdId] = useState<number | null>(null);
  const [newTamanho, setNewTamanho] = useState("");
  const [newEstoque, setNewEstoque] = useState("10");
  const [sizeEdits, setSizeEdits] = useState<Record<number, { tamanho: string; estoque: string }>>({});

  const categorias = catalog?.categorias ?? [];
  const subcategorias = catalog?.subcategorias ?? [];
  const produtos = catalog?.produtos ?? [];
  const catById = new Map(categorias.map((c) => [c.id, c.nome]));

  function invalidateCatalog() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: ["catalog"] }),
      queryClient.invalidateQueries({ queryKey: ["produto"] }),
    ]);
  }

  function openNew() {
    setForm({
      ...EMPTY_PRODUCT,
      subcategoria_id: subcategorias[0] ? String(subcategorias[0].id) : "",
    });
    setEditingId("new");
  }

  function openEdit(p: ProdutoDTO) {
    setForm({
      nome: p.nome,
      descricao: p.descricao,
      preco: String(p.preco),
      preco_promocional: p.preco_promocional != null ? String(p.preco_promocional) : "",
      imagem_url: p.imagem_url,
      subcategoria_id: String(p.subcategoria_id),
      destaque: p.destaque,
    });
    setEditingId(p.id);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const preco = Number(form.preco.replace(",", "."));
    const promo = form.preco_promocional.trim()
      ? Number(form.preco_promocional.replace(",", "."))
      : null;
    const subId = Number(form.subcategoria_id);
    if (!Number.isFinite(preco) || preco < 0) {
      toast.error("Informe um preço válido.");
      return;
    }
    if (promo != null && (!Number.isFinite(promo) || promo < 0 || promo >= preco)) {
      toast.error("O preço promocional deve ser menor que o preço original.");
      return;
    }
    if (!Number.isInteger(subId) || subId <= 0) {
      toast.error("Selecione uma subcategoria.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        descricao: form.descricao.trim(),
        preco,
        preco_promocional: promo,
        imagem_url: form.imagem_url.trim() || "/images/products/camisa-minimalista.jpg",
        subcategoria_id: subId,
        destaque: form.destaque,
      };
      if (editingId === "new") {
        const { error } = await supabase.from("produtos").insert(payload);
        if (error) throw error;
        toast.success("Produto cadastrado! Agora adicione os tamanhos e estoque.");
      } else if (typeof editingId === "number") {
        const { error } = await supabase.from("produtos").update(payload).eq("id", editingId);
        if (error) throw error;
        toast.success("Produto atualizado.");
      }
      setEditingId(null);
      await invalidateCatalog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar produto.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(id: number) {
    const { error } = await supabase.from("produtos").delete().eq("id", id);
    if (error) {
      toast.error(
        error.code === "23503"
          ? "Este produto possui pedidos associados e não pode ser excluído."
          : error.message,
      );
      return;
    }
    toast.success("Produto removido.");
    await invalidateCatalog();
  }

  async function handleAddSize(produtoId: number) {
    const tam = newTamanho.trim().toUpperCase();
    const est = Number(newEstoque);
    if (!tam || !Number.isInteger(est) || est < 0) {
      toast.error("Informe um tamanho válido e estoque >= 0.");
      return;
    }
    const { error } = await supabase
      .from("tamanhos_produto")
      .insert({ produto_id: produtoId, tamanho: tam, estoque: est });
    if (error) {
      toast.error(error.code === "23505" ? "Este tamanho já existe para o produto." : error.message);
      return;
    }
    setNewTamanho("");
    setNewEstoque("10");
    toast.success(`Tamanho ${tam} adicionado.`);
    await invalidateCatalog();
  }

  async function handleUpdateSize(sizeId: number) {
    const edit = sizeEdits[sizeId];
    if (!edit) return;
    const est = Number(edit.estoque);
    if (!edit.tamanho.trim() || !Number.isInteger(est) || est < 0) {
      toast.error("Informe tamanho e estoque válido (>= 0).");
      return;
    }
    const { error } = await supabase
      .from("tamanhos_produto")
      .update({ tamanho: edit.tamanho.trim().toUpperCase(), estoque: est })
      .eq("id", sizeId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Estoque atualizado.");
    await invalidateCatalog();
  }

  async function handleDeleteSize(sizeId: number) {
    const { error } = await supabase.from("tamanhos_produto").delete().eq("id", sizeId);
    if (error) {
      toast.error(
        error.code === "23503"
          ? "Este tamanho já foi usado em um pedido e não pode ser removido."
          : error.message,
      );
      return;
    }
    toast.success("Tamanho removido.");
    await invalidateCatalog();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="display-title text-2xl sm:text-3xl">Produtos &amp; Estoque ({produtos.length})</h2>
        {editingId === null && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 bg-primary px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo produto
          </button>
        )}
      </div>

      {editingId !== null && (
        <form
          onSubmit={(e) => void handleSaveProduct(e)}
          className="space-y-4 border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="display-title text-xl">
              {editingId === "new" ? "Cadastrar produto" : "Editar produto"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="font-mono text-xs uppercase text-muted-foreground"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">Nome</label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">
                Categoria / Subcategoria
              </label>
              <select
                required
                value={form.subcategoria_id}
                onChange={(e) => setForm({ ...form, subcategoria_id: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {subcategorias.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {catById.get(sub.categoria_id) ?? ""} — {sub.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">
                Preço (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.preco}
                onChange={(e) => setForm({ ...form, preco: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">
                Preço promocional (opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.preco_promocional}
                onChange={(e) => setForm({ ...form, preco_promocional: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">
                URL da imagem
              </label>
              <input
                type="text"
                required
                value={form.imagem_url}
                onChange={(e) => setForm({ ...form, imagem_url: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase text-muted-foreground">
                Descrição
              </label>
              <textarea
                required
                rows={3}
                maxLength={300}
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.destaque}
              onChange={(e) => setForm({ ...form, destaque: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Exibir em &quot;Novos lançamentos&quot; na página inicial
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary px-6 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-primary-foreground"
            >
              {saving ? "Salvando..." : "Salvar produto"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando produtos...</p>
      ) : (
        <div className="space-y-3">
          {produtos.map((p) => {
            const expanded = openSizesProdId === p.id;
            const totalEst = p.tamanhos.reduce((acc, t) => acc + t.estoque, 0);
            return (
              <div key={p.id} className="border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={p.imagem_url}
                      alt={p.nome}
                      className="h-16 w-14 shrink-0 bg-surface-dark object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{p.nome}</p>
                      <p className="font-mono text-[11px] uppercase text-muted-foreground">
                        {p.categoria_nome} · {p.subcategoria_nome} · Estoque total: {totalEst}
                      </p>
                      <p className="text-sm font-bold text-primary">
                        {formatBRL(p.preco_promocional ?? p.preco)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!expanded) {
                          const init: Record<number, { tamanho: string; estoque: string }> = {};
                          for (const t of p.tamanhos) {
                            init[t.id] = { tamanho: t.tamanho, estoque: String(t.estoque) };
                          }
                          setSizeEdits((prev) => ({ ...prev, ...init }));
                        }
                        setOpenSizesProdId(expanded ? null : p.id);
                      }}
                      className="inline-flex items-center gap-1 border border-border px-3 py-1.5 font-mono text-[11px] uppercase hover:border-foreground"
                    >
                      Tamanhos ({p.tamanhos.length})
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="border border-border p-2 hover:border-primary hover:text-primary"
                      aria-label={`Editar ${p.nome}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      className="border border-border p-2 hover:border-primary hover:text-primary"
                      aria-label={`Excluir ${p.nome}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-4 border-t border-border bg-background/60 p-4">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {p.tamanhos.map((tam) => {
                        const cur = sizeEdits[tam.id] ?? {
                          tamanho: tam.tamanho,
                          estoque: String(tam.estoque),
                        };
                        return (
                          <div
                            key={tam.id}
                            className="flex items-center gap-2 border border-border bg-card p-2.5"
                          >
                            <input
                              type="text"
                              maxLength={10}
                              value={cur.tamanho}
                              onChange={(e) =>
                                setSizeEdits((prev) => ({
                                  ...prev,
                                  [tam.id]: { ...cur, tamanho: e.target.value },
                                }))
                              }
                              className="w-20 border border-input bg-background px-2 py-1 text-xs font-semibold uppercase"
                            />
                            <input
                              type="number"
                              min="0"
                              value={cur.estoque}
                              onChange={(e) =>
                                setSizeEdits((prev) => ({
                                  ...prev,
                                  [tam.id]: { ...cur, estoque: e.target.value },
                                }))
                              }
                              className="w-20 border border-input bg-background px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => void handleUpdateSize(tam.id)}
                              className="bg-foreground px-2.5 py-1 text-[11px] font-medium uppercase text-background hover:bg-primary"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSize(tam.id)}
                              className="ml-auto p-1 text-muted-foreground hover:text-primary"
                              aria-label="Remover tamanho"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <input
                        type="text"
                        maxLength={10}
                        placeholder="Novo tam (ex: G)"
                        value={newTamanho}
                        onChange={(e) => setNewTamanho(e.target.value)}
                        className="w-36 border border-input bg-background px-2.5 py-1.5 text-xs uppercase"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Estoque"
                        value={newEstoque}
                        onChange={(e) => setNewEstoque(e.target.value)}
                        className="w-24 border border-input bg-background px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddSize(p.id)}
                        className="bg-primary px-4 py-1.5 text-xs font-semibold uppercase text-primary-foreground"
                      >
                        + Adicionar tamanho
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}