import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

interface EntrarSearch {
  next?: string | undefined;
}

export const Route = createFileRoute("/entrar")({
  validateSearch: (search: Record<string, unknown>): EntrarSearch => ({
    next: typeof search["next"] === "string" && search["next"].startsWith("/") ? search["next"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Entrar ou Cadastrar — MadOutfit's" },
      { name: "description", content: "Acesse sua conta ou crie seu cadastro na MadOutfit's." },
      { property: "og:title", content: "Entrar ou Cadastrar — MadOutfit's" },
      { property: "og:description", content: "Acesse sua conta ou crie seu cadastro na MadOutfit's." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EntrarPage,
});

function EntrarPage() {
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();

  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigatedRef = useRef(false);

  useEffect(() => {
    if (user && !navigatedRef.current) {
      navigatedRef.current = true;
      void navigate({ to: next === "/carrinho" ? "/carrinho" : "/conta" });
    }
  }, [navigate, next, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      toast.error("Informe um e-mail válido.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Link de redefinição enviado para o seu e-mail.");
        setMode("login");
        return;
      }

      if (senha.length < 6) {
        toast.error("A senha deve ter pelo menos 6 caracteres.");
        return;
      }

      if (mode === "register") {
        const cleanNome = nome.trim();
        if (cleanNome.length < 2) {
          toast.error("Informe seu nome completo.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: senha,
          options: {
            emailRedirectTo: window.location.origin,
            data: { nome: cleanNome },
          },
        });
        if (error) throw error;
        if (data.session) {
          await refreshProfile();
          toast.success("Cadastro realizado! Bem-vindo à MadOutfit's.");
          if (!navigatedRef.current) {
            navigatedRef.current = true;
            void navigate({ to: next === "/carrinho" ? "/carrinho" : "/conta" });
          }
        } else {
          toast.success("Conta criada! Verifique seu e-mail para confirmar o acesso.");
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: senha,
      });
      if (error) throw error;
      await refreshProfile();
      toast.success("Login realizado com sucesso.");
      if (!navigatedRef.current) {
        navigatedRef.current = true;
        void navigate({ to: next === "/carrinho" ? "/carrinho" : "/conta" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro na autenticação.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="border border-border bg-card p-6 sm:p-8">
        <p className="eyebrow-label mb-2">Área do cliente</p>
        <h1 className="display-title text-4xl">
          {mode === "login"
            ? "Entrar na conta"
            : mode === "register"
              ? "Criar cadastro"
              : "Recuperar senha"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "login"
            ? "Acesse seus pedidos, endereços e finalize compras com agilidade."
            : mode === "register"
              ? "Preencha seus dados para começar a comprar na MadOutfit's."
              : "Informe seu e-mail para receber o link de redefinição."}
        </p>

        {mode !== "forgot" && (
          <div className="mt-6 grid grid-cols-2 border border-border">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2.5 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                mode === "login"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`py-2.5 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                mode === "register"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              Cadastrar
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          {mode === "register" && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-nome"
                className="block font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground"
              >
                Nome completo
              </label>
              <input
                id="auth-nome"
                type="text"
                required
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground"
            >
              E-mail
            </label>
            <input
              id="auth-email"
              type="email"
              required
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-senha"
                className="block font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground"
              >
                Senha
              </label>
              <input
                id="auth-senha"
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting
              ? "Processando..."
              : mode === "login"
                ? "Entrar"
                : mode === "register"
                  ? "Criar conta"
                  : "Enviar link"}
          </button>
        </form>

        <div className="mt-5 text-center">
          {mode === "login" ? (
            <button
              type="button"
              onClick={() => setMode("forgot")}
              className="font-mono text-[11px] tracking-[0.1em] uppercase text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Esqueci minha senha
            </button>
          ) : mode === "forgot" ? (
            <button
              type="button"
              onClick={() => setMode("login")}
              className="font-mono text-[11px] tracking-[0.1em] uppercase text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Voltar para o login
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}