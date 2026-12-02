import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { catalogQueryOptions } from "@/lib/catalog";
import { slugify } from "@/lib/format";

export function AdminCategoriesTab() {
  const queryClient = useQueryClient();
  const { data: catalog } = useQuery(catalogQueryOptions);
  const categorias = catalog?.categorias ?? [];
  const subcategorias = catalog?.subcategorias ?? [];

  const [catName, setCatName] = useState("");
  const [editCatId, setEditCatId] = useState<number | null>(null);

  const [subName, setSubName] = useState("");
  const [subCatId, setSubCatId] = useState("");
  const [editSubId, setEditSubId] = useState<number | null>(null);

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleSaveCat(e: React.FormEvent) {
    e.preventDefault();
    const nome = catName.trim();
    if (!nome) return;
    const slug = slugify(nome);
    if (editCatId != null) {
      const { error } = await supabase.from("categorias").update({ nome, slug }).eq("id", editCatId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Categoria atualizada.");
    } else {
      const { error } = await supabase.from("categorias").insert({ nome, slug });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Categoria criada.");
    }
    setCatName("");
    setEditCatId(null);
    await refresh();
  }

  async function handleDeleteCat(id: number) {
    const { error } = await supabase.from("categorias").delete().eq("id", id);
    if (error) {
      toast.error(
        error.code === "23503"
          ? "Remova as subcategorias desta categoria antes de excluí-la."
          : error.message,
      );
      return;
    }
    toast.success("Categoria removida.");
    await refresh();
  }

  async function handleSaveSub(e: React.FormEvent) {
    e.preventDefault();
    const nome = subName.trim();
    const categoria_id = Number(subCatId || categorias[0]?.id);
    if (!nome || !categoria_id) return;
    const slug = slugify(nome);
    if (editSubId != null) {
      const { error } = await supabase
        .from("subcategorias")
        .update({ nome, slug, categoria_id })
        .eq("id", editSubId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Subcategoria atualizada.");
    } else {
      const { error } = await supabase.from("subcategorias").insert({ nome, slug, categoria_id });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Subcategoria criada.");
    }
    setSubName("");
    setEditSubId(null);
    await refresh();
  }

  async function handleDeleteSub(id: number) {
    const { error } = await supabase.from("subcategorias").delete().eq("id", id);
    if (error) {
      toast.error(
        error.code === "23503"
          ? "Esta subcategoria possui produtos vinculados e não pode ser removida."
          : error.message,
      );
      return;
    }
    toast.success("Subcategoria removida.");
    await refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-4 border border-border bg-card p-5">
        <h2 className="display-title border-b border-border pb-3 text-2xl">Categorias</h2>
        <form onSubmit={(e) => void handleSaveCat(e)} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Nome da categoria"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="flex-1 border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="bg-primary px-4 py-2 text-xs font-semibold uppercase text-primary-foreground"
          >
            {editCatId != null ? "Salvar" : "Criar"}
          </button>
        </form>
        <ul className="divide-y divide-border border border-border">
          {categorias.map((c) => (
            <li key={c.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
              <span>{c.nome}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditCatId(c.id);
                    setCatName(c.nome);
                  }}
                  className="p-1 text-muted-foreground hover:text-primary"
                  aria-label={`Editar ${c.nome}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteCat(c.id)}
                  className="p-1 text-muted-foreground hover:text-primary"
                  aria-label={`Excluir ${c.nome}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4 border border-border bg-card p-5">
        <h2 className="display-title border-b border-border pb-3 text-2xl">Subcategorias</h2>
        <form onSubmit={(e) => void handleSaveSub(e)} className="space-y-2">
          <select
            value={subCatId || String(categorias[0]?.id ?? "")}
            onChange={(e) => setSubCatId(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Nome da subcategoria"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="flex-1 border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="bg-primary px-4 py-2 text-xs font-semibold uppercase text-primary-foreground"
            >
              {editSubId != null ? "Salvar" : "Criar"}
            </button>
          </div>
        </form>
        <ul className="max-h-96 divide-y divide-border overflow-y-auto border border-border">
          {subcategorias.map((s) => {
            const parent = categorias.find((c) => c.id === s.categoria_id);
            return (
              <li key={s.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                <div>
                  <span className="font-medium">{s.nome}</span>
                  <span className="ml-2 font-mono text-[10px] uppercase text-muted-foreground">
                    ({parent?.nome ?? ""})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditSubId(s.id);
                      setSubName(s.nome);
                      setSubCatId(String(s.categoria_id));
                    }}
                    className="p-1 text-muted-foreground hover:text-primary"
                    aria-label={`Editar ${s.nome}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSub(s.id)}
                    className="p-1 text-muted-foreground hover:text-primary"
                    aria-label={`Excluir ${s.nome}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}