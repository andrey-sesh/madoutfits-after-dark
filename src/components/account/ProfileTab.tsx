import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { formatPhone } from "@/lib/format";

export function ProfileTab() {
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  const [nome, setNome] = useState(profile?.nome ?? "");
  const [email, setEmail] = useState(profile?.email ?? user?.email ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [phoneInput, setPhoneInput] = useState("");
  const [editingPhoneId, setEditingPhoneId] = useState<number | null>(null);
  const [savingPhone, setSavingPhone] = useState(false);

  useEffect(() => {
    if (profile) {
      setNome(profile.nome);
      setEmail(profile.email);
    }
  }, [profile]);

  const { data: telefones = [] } = useQuery({
    queryKey: ["account", "telefones", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("telefones").select("*").order("id");
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const cleanNome = nome.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanNome.length < 2) {
      toast.error("Informe seu nome.");
      return;
    }
    setSavingProfile(true);
    try {
      const { error: profErr } = await supabase
        .from("profiles")
        .update({ nome: cleanNome, email: cleanEmail, updated_at: new Date().toISOString() })
        .eq("id", user.id);
      if (profErr) throw profErr;

      if (cleanEmail !== (user.email ?? "").toLowerCase()) {
        const { error: authErr } = await supabase.auth.updateUser({
          email: cleanEmail,
          data: { nome: cleanNome },
        });
        if (authErr) throw authErr;
      } else {
        await supabase.auth.updateUser({ data: { nome: cleanNome } });
      }
      await refreshProfile();
      toast.success("Dados cadastrais atualizados!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar dados.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    setSavingPassword(true);
    try {
      const payload: { password: string; current_password?: string } = { password: newPassword };
      if (currentPassword) payload.current_password = currentPassword;
      const { error } = await supabase.auth.updateUser(payload);
      if (error) throw error;
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Senha atualizada com sucesso!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar senha.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const formatted = formatPhone(phoneInput);
    if (formatted.replace(/\D/g, "").length < 10) {
      toast.error("Informe um telefone válido com DDD.");
      return;
    }
    setSavingPhone(true);
    try {
      if (editingPhoneId != null) {
        const { error } = await supabase
          .from("telefones")
          .update({ num_telefone: formatted })
          .eq("id", editingPhoneId);
        if (error) throw error;
        toast.success("Telefone atualizado.");
      } else {
        const { error } = await supabase
          .from("telefones")
          .insert({ user_id: user.id, num_telefone: formatted });
        if (error) throw error;
        toast.success("Telefone cadastrado.");
      }
      setPhoneInput("");
      setEditingPhoneId(null);
      await queryClient.invalidateQueries({ queryKey: ["account", "telefones"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar telefone.");
    } finally {
      setSavingPhone(false);
    }
  }

  async function handleDeletePhone(id: number) {
    const { error } = await supabase.from("telefones").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover telefone.");
      return;
    }
    toast.success("Telefone removido.");
    await queryClient.invalidateQueries({ queryKey: ["account", "telefones"] });
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="space-y-4 border border-border bg-card p-5 sm:p-6"
      >
        <h2 className="display-title border-b border-border pb-3 text-2xl">Dados cadastrais</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
              Nome completo
            </label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="bg-primary px-6 py-3 font-display text-sm tracking-[0.08em] uppercase text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {savingProfile ? "Salvando..." : "Salvar dados"}
          </button>
        </div>
      </form>

      <div className="space-y-4 border border-border bg-card p-5 sm:p-6">
        <h2 className="display-title border-b border-border pb-3 text-2xl">Meus telefones</h2>
        <form onSubmit={(e) => void handleSavePhone(e)} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="tel"
            placeholder="(11) 99999-9999"
            value={phoneInput}
            onChange={(e) => setPhoneInput(formatPhone(e.target.value))}
            className="flex-1 border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={savingPhone}
              className="bg-primary px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {editingPhoneId != null ? "Atualizar" : "+ Adicionar"}
            </button>
            {editingPhoneId != null && (
              <button
                type="button"
                onClick={() => {
                  setEditingPhoneId(null);
                  setPhoneInput("");
                }}
                className="border border-border px-4 py-2.5 text-xs uppercase text-muted-foreground"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {telefones.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum telefone cadastrado.</p>
        ) : (
          <ul className="divide-y divide-border border border-border">
            {telefones.map((tel) => (
              <li key={tel.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {tel.num_telefone}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPhoneId(tel.id);
                      setPhoneInput(tel.num_telefone);
                    }}
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Editar telefone"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePhone(tel.id)}
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Remover telefone"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form
        onSubmit={(e) => void handleSavePassword(e)}
        className="space-y-4 border border-border bg-card p-5 sm:p-6"
      >
        <h2 className="display-title border-b border-border pb-3 text-2xl">Alterar senha</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
              Senha atual
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Informe sua senha atual"
              className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
              Nova senha
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingPassword}
            className="border border-foreground px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-foreground hover:bg-foreground hover:text-background disabled:opacity-50"
          >
            {savingPassword ? "Atualizando..." : "Atualizar senha"}
          </button>
        </div>
      </form>
    </div>
  );
}