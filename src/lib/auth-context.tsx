import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export interface UserProfile {
  id: string;
  nome: string;
  email: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();

  const loadUserDetails = useCallback(async (authUser: User | null) => {
    if (!authUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const [profRes, rolesRes] = await Promise.all([
      supabase.from("profiles").select("id, nome, email").eq("id", authUser.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", authUser.id),
    ]);
    if (profRes.data) {
      setProfile(profRes.data);
    } else {
      const fallbackNome =
        (typeof authUser.user_metadata?.["nome"] === "string" && authUser.user_metadata["nome"]) ||
        authUser.email?.split("@")[0] ||
        "Cliente";
      setProfile({ id: authUser.id, nome: fallbackNome, email: authUser.email ?? "" });
    }
    setIsAdmin((rolesRes.data ?? []).some((r) => r.role === "admin"));
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    const authUser = data.user ?? null;
    setUser(authUser);
    await loadUserDetails(authUser);
  }, [loadUserDetails]);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!active) return;
        const authUser = data.user ?? null;
        setUser(authUser);
        await loadUserDetails(authUser);
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      void loadUserDetails(nextUser).finally(() => setLoading(false));
      void router.invalidate();
      if (event !== "SIGNED_OUT") {
        void queryClient.invalidateQueries();
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadUserDetails, queryClient, router]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    queryClient.removeQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["admin"] });
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, loading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}