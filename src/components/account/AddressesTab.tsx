import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ESTADOS_BR, formatCep } from "@/lib/format";

interface EnderecoForm {
  identificacao_endereco: string;
  nome_destinatario: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  principal: boolean;
}

const EMPTY_FORM: EnderecoForm = {
  identificacao_endereco: "",
  nome_destinatario: "",
  cep: "",
  rua: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "SP",
  principal: false,
};

export function AddressesTab() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<EnderecoForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const { data: enderecos = [], isLoading } = useQuery({
    queryKey: ["account", "enderecos", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enderecos")
        .select("*")
        .order("principal", { ascending: false })
        .order("id", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  function openNew() {
    setForm({
      ...EMPTY_FORM,
      nome_destinatario: profile?.nome ?? "",
      principal: enderecos.length === 0,
    });
    setEditingId("new");
  }

  function openEdit(end: (typeof enderecos)[number]) {
    setForm({
      identificacao_endereco: end.identificacao_endereco,
      nome_destinatario: end.nome_destinatario,
      cep: end.cep,
      rua: end.rua,
      numero: end.numero,
      complemento: end.complemento ?? "",
      bairro: end.bairro,
      cidade: end.cidade,
      estado: end.estado,
      principal: end.principal,
    });
    setEditingId(end.id);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const cleanCep = formatCep(form.cep);
    if (cleanCep.length !== 9) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        identificacao_endereco: form.identificacao_endereco.trim(),
        nome_destinatario: form.nome_destinatario.trim(),
        cep: cleanCep,
        rua: form.rua.trim(),
        numero: form.numero.trim(),
        complemento: form.complemento.trim() || null,
        bairro: form.bairro.trim(),
        cidade: form.cidade.trim(),
        estado: form.estado.trim().toUpperCase().slice(0, 2),
        principal: form.principal,
      };

      if (editingId === "new") {
        const { error } = await supabase
          .from("enderecos")
          .insert({ ...payload, user_id: user.id });
        if (error) throw error;
        toast.success("Endereço cadastrado com sucesso!");
      } else if (typeof editingId === "number") {
        const { error } = await supabase
          .from("enderecos")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        toast.success("Endereço atualizado com sucesso!");
      }
      setEditingId(null);
      await queryClient.invalidateQueries({ queryKey: ["account", "enderecos"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar endereço.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSetPrincipal(id: number) {
    const { error } = await supabase.from("enderecos").update({ principal: true }).eq("id", id);
    if (error) {
      toast.error("Não foi possível definir o endereço principal.");
      return;
    }
    toast.success("Endereço principal atualizado.");
    await queryClient.invalidateQueries({ queryKey: ["account", "enderecos"] });
  }

  async function handleDelete(id: number) {
    const { error } = await supabase.from("enderecos").delete().eq("id", id);
    if (error) {
      if (error.code === "23503") {
        toast.error("Este endereço está vinculado a um pedido e não pode ser excluído.");
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success("Endereço removido.");
    await queryClient.invalidateQueries({ queryKey: ["account", "enderecos"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="display-title text-2xl sm:text-3xl">Meus endereços</h2>
        {editingId === null && (
          <button
            type="button"
            onClick={openNew}
            className="font-mono text-xs font-medium tracking-[0.12em] uppercase text-primary underline underline-offset-4 hover:opacity-80"
          >
            + Adicionar novo
          </button>
        )}
      </div>

      {editingId !== null && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-5 border border-border bg-card p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="display-title text-xl sm:text-2xl">
              {editingId === "new" ? "Novo endereço" : "Editar endereço"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="font-mono text-xs uppercase text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Identificação do endereço
              </label>
              <input
                type="text"
                required
                maxLength={45}
                placeholder="Casa, Trabalho..."
                value={form.identificacao_endereco}
                onChange={(e) => setForm({ ...form, identificacao_endereco: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Nome do destinatário
              </label>
              <input
                type="text"
                required
                maxLength={45}
                value={form.nome_destinatario}
                onChange={(e) => setForm({ ...form, nome_destinatario: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                CEP
              </label>
              <input
                type="text"
                required
                placeholder="00000-000"
                value={form.cep}
                onChange={(e) => setForm({ ...form, cep: formatCep(e.target.value) })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Rua / Logradouro
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.rua}
                onChange={(e) => setForm({ ...form, rua: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Número
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={form.numero}
                onChange={(e) => setForm({ ...form, numero: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Complemento (opcional)
              </label>
              <input
                type="text"
                maxLength={45}
                placeholder="Apto, bloco..."
                value={form.complemento}
                onChange={(e) => setForm({ ...form, complemento: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Bairro
              </label>
              <input
                type="text"
                required
                maxLength={45}
                value={form.bairro}
                onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Cidade
              </label>
              <input
                type="text"
                required
                maxLength={45}
                value={form.cidade}
                onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
                Estado (UF)
              </label>
              <select
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              >
                {ESTADOS_BR.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-foreground">
            <input
              type="checkbox"
              checked={form.principal}
              onChange={(e) => setForm({ ...form, principal: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Definir como endereço de entrega principal
          </label>

          <div className="flex flex-wrap justify-end gap-4 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="px-4 py-2.5 font-mono text-xs uppercase text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-primary px-7 py-3 font-display text-sm tracking-[0.08em] uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando endereços...</p>
      ) : enderecos.length === 0 ? (
        <div className="border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Nenhum endereço cadastrado ainda. Clique em &quot;+ Adicionar novo&quot; para começar.
        </div>
      ) : (
        <div className="space-y-4">
          {enderecos.map((end) => (
            <div
              key={end.id}
              className={`border p-5 transition-colors ${
                end.principal ? "border-primary/60 bg-accent" : "border-border bg-card"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <h3 className="display-title text-lg">{end.identificacao_endereco}</h3>
                  {end.principal && (
                    <span className="bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-primary-foreground">
                      Principal
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs uppercase">
                  {!end.principal && (
                    <button
                      type="button"
                      onClick={() => void handleSetPrincipal(end.id)}
                      className="text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      Definir principal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(end)}
                    className="text-primary hover:underline"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(end.id)}
                    className="text-primary hover:underline"
                  >
                    Excluir
                  </button>
                </div>
              </div>
              <div className="mt-3 space-y-0.5 text-sm">
                <p className="font-medium text-foreground">{end.nome_destinatario}</p>
                <p className="text-muted-foreground">
                  {end.rua}, {end.numero}
                  {end.complemento ? ` - ${end.complemento}` : ""}
                </p>
                <p className="text-muted-foreground">
                  {end.bairro} — {end.cidade} / {end.estado}
                </p>
                <p className="text-muted-foreground">CEP: {end.cep}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}