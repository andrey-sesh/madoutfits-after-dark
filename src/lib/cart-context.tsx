import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth-context";
import { getEffectivePrice, type ProdutoDTO, type TamanhoDTO } from "./catalog";

const GUEST_CART_KEY = "madoutfits_guest_cart_v1";

export interface CartItem {
  itemId: number | null;
  tamanhoProdutoId: number;
  produtoId: number;
  nome: string;
  imagemUrl: string;
  tamanho: string;
  precoUnit: number;
  quantidade: number;
  estoqueDisponivel: number;
}

interface CartContextValue {
  items: CartItem[];
  pedidoId: number | null;
  total: number;
  itemCount: number;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  quickBuyProduct: ProdutoDTO | null;
  openQuickBuy: (produto: ProdutoDTO) => void;
  closeQuickBuy: () => void;
  addItem: (produto: ProdutoDTO, tamanho: TamanhoDTO, quantidade?: number) => Promise<boolean>;
  updateQuantity: (tamanhoProdutoId: number, quantidade: number) => Promise<void>;
  removeItem: (tamanhoProdutoId: number) => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [pedidoId, setPedidoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickBuyProduct, setQuickBuyProduct] = useState<ProdutoDTO | null>(null);

  const ensureUserCartPedido = useCallback(async (userId: string): Promise<number> => {
    const { data: existing } = await supabase
      .from("pedidos")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "carrinho")
      .maybeSingle();
    if (existing) return existing.id;

    const { data: created, error } = await supabase
      .from("pedidos")
      .insert({ user_id: userId, status: "carrinho", valor_total: 0 })
      .select("id")
      .single();
    if (error) {
      const { data: retry } = await supabase
        .from("pedidos")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "carrinho")
        .maybeSingle();
      if (retry) return retry.id;
      throw error;
    }
    return created.id;
  }, []);

  const loadDbCart = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const { data: pedido } = await supabase
        .from("pedidos")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "carrinho")
        .maybeSingle();

      if (!pedido) {
        setPedidoId(null);
        setItems([]);
        return;
      }
      setPedidoId(pedido.id);

      const { data: rows, error } = await supabase
        .from("itens_pedido")
        .select(
          "id, quantidade, preco_unit, tamanho_produto_id, tamanhos_produto(id, tamanho, estoque, produto_id, produtos(id, nome, imagem_url, preco, preco_promocional))",
        )
        .eq("pedido_id", pedido.id)
        .order("id");
      if (error) throw error;

      const mapped: CartItem[] = [];
      for (const row of rows ?? []) {
        const tam = row.tamanhos_produto;
        const prod = tam?.produtos;
        if (!tam || !prod) continue;
        mapped.push({
          itemId: row.id,
          tamanhoProdutoId: row.tamanho_produto_id,
          produtoId: prod.id,
          nome: prod.nome,
          imagemUrl: prod.imagem_url,
          tamanho: tam.tamanho,
          precoUnit: Number(prod.preco_promocional ?? prod.preco),
          quantidade: row.quantidade,
          estoqueDisponivel: tam.estoque,
        });
      }
      setItems(mapped);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (user) {
      await loadDbCart(user.id);
    } else {
      setPedidoId(null);
      setItems(readGuestCart());
    }
  }, [loadDbCart, user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setPedidoId(null);
      setItems(readGuestCart());
      return;
    }
    let cancelled = false;
    (async () => {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        try {
          const pId = await ensureUserCartPedido(user.id);
          for (const g of guestItems) {
            const { data: current } = await supabase
              .from("itens_pedido")
              .select("id, quantidade")
              .eq("pedido_id", pId)
              .eq("tamanho_produto_id", g.tamanhoProdutoId)
              .maybeSingle();
            if (current) {
              const nextQty = Math.min(current.quantidade + g.quantidade, Math.max(1, g.estoqueDisponivel));
              await supabase
                .from("itens_pedido")
                .update({ quantidade: nextQty, preco_unit: g.precoUnit })
                .eq("id", current.id);
            } else {
              await supabase.from("itens_pedido").insert({
                pedido_id: pId,
                tamanho_produto_id: g.tamanhoProdutoId,
                quantidade: g.quantidade,
                preco_unit: g.precoUnit,
              });
            }
          }
          window.localStorage.removeItem(GUEST_CART_KEY);
        } catch {
          // ignore merge conflicts
        }
      }
      if (!cancelled) await loadDbCart(user.id);
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, ensureUserCartPedido, loadDbCart, user]);

  const addItem = useCallback(
    async (produto: ProdutoDTO, tamanho: TamanhoDTO, quantidade = 1): Promise<boolean> => {
      if (tamanho.estoque <= 0) {
        toast.error("Tamanho esgotado no momento.");
        return false;
      }
      const qty = Math.max(1, Math.min(quantidade, tamanho.estoque));
      const precoUnit = getEffectivePrice(produto);

      if (!user) {
        const current = readGuestCart();
        const existing = current.find((i) => i.tamanhoProdutoId === tamanho.id);
        let next: CartItem[];
        if (existing) {
          const mergedQty = Math.min(existing.quantidade + qty, tamanho.estoque);
          next = current.map((i) =>
            i.tamanhoProdutoId === tamanho.id
              ? { ...i, quantidade: mergedQty, estoqueDisponivel: tamanho.estoque, precoUnit }
              : i,
          );
        } else {
          next = [
            ...current,
            {
              itemId: null,
              tamanhoProdutoId: tamanho.id,
              produtoId: produto.id,
              nome: produto.nome,
              imagemUrl: produto.imagem_url,
              tamanho: tamanho.tamanho,
              precoUnit,
              quantidade: qty,
              estoqueDisponivel: tamanho.estoque,
            },
          ];
        }
        writeGuestCart(next);
        setItems(next);
        setDrawerOpen(true);
        toast.success(`${produto.nome} (${tamanho.tamanho}) adicionado ao carrinho.`);
        return true;
      }

      try {
        const pId = pedidoId ?? (await ensureUserCartPedido(user.id));
        const { data: existing } = await supabase
          .from("itens_pedido")
          .select("id, quantidade")
          .eq("pedido_id", pId)
          .eq("tamanho_produto_id", tamanho.id)
          .maybeSingle();

        if (existing) {
          const nextQty = Math.min(existing.quantidade + qty, tamanho.estoque);
          const { error } = await supabase
            .from("itens_pedido")
            .update({ quantidade: nextQty, preco_unit: precoUnit })
            .eq("id", existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("itens_pedido").insert({
            pedido_id: pId,
            tamanho_produto_id: tamanho.id,
            quantidade: qty,
            preco_unit: precoUnit,
          });
          if (error) throw error;
        }
        await loadDbCart(user.id);
        setDrawerOpen(true);
        toast.success(`${produto.nome} (${tamanho.tamanho}) adicionado ao carrinho.`);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Erro ao adicionar ao carrinho.");
        return false;
      }
    },
    [ensureUserCartPedido, loadDbCart, pedidoId, user],
  );

  const updateQuantity = useCallback(
    async (tamanhoProdutoId: number, quantidade: number) => {
      const target = items.find((i) => i.tamanhoProdutoId === tamanhoProdutoId);
      if (!target) return;
      if (quantidade <= 0) {
        await (async () => {
          if (!user) {
            const next = items.filter((i) => i.tamanhoProdutoId !== tamanhoProdutoId);
            writeGuestCart(next);
            setItems(next);
          } else if (target.itemId != null) {
            await supabase.from("itens_pedido").delete().eq("id", target.itemId);
            await loadDbCart(user.id);
          }
        })();
        return;
      }
      const clamped = Math.min(quantidade, Math.max(1, target.estoqueDisponivel));
      if (!user) {
        const next = items.map((i) =>
          i.tamanhoProdutoId === tamanhoProdutoId ? { ...i, quantidade: clamped } : i,
        );
        writeGuestCart(next);
        setItems(next);
        return;
      }
      if (target.itemId != null) {
        const { error } = await supabase
          .from("itens_pedido")
          .update({ quantidade: clamped })
          .eq("id", target.itemId);
        if (error) {
          toast.error("Não foi possível atualizar a quantidade.");
          return;
        }
        await loadDbCart(user.id);
      }
    },
    [items, loadDbCart, user],
  );

  const removeItem = useCallback(
    async (tamanhoProdutoId: number) => {
      const target = items.find((i) => i.tamanhoProdutoId === tamanhoProdutoId);
      if (!target) return;
      if (!user) {
        const next = items.filter((i) => i.tamanhoProdutoId !== tamanhoProdutoId);
        writeGuestCart(next);
        setItems(next);
        toast.success("Item removido do carrinho.");
        return;
      }
      if (target.itemId != null) {
        const { error } = await supabase.from("itens_pedido").delete().eq("id", target.itemId);
        if (error) {
          toast.error("Não foi possível remover o item.");
          return;
        }
        await loadDbCart(user.id);
        toast.success("Item removido do carrinho.");
      }
    },
    [items, loadDbCart, user],
  );

  const openQuickBuy = useCallback(
    (produto: ProdutoDTO) => {
      const available = produto.tamanhos.filter((t) => t.estoque > 0);
      if (available.length === 0) {
        toast.error("Produto indisponível no momento.");
        return;
      }
      if (available.length === 1 && available[0]) {
        void addItem(produto, available[0], 1);
        return;
      }
      setQuickBuyProduct(produto);
    },
    [addItem],
  );

  const closeQuickBuy = useCallback(() => setQuickBuyProduct(null), []);

  const total = useMemo(
    () => items.reduce((acc, item) => acc + item.precoUnit * item.quantidade, 0),
    [items],
  );
  const itemCount = useMemo(
    () => items.reduce((acc, item) => acc + item.quantidade, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        pedidoId,
        total,
        itemCount,
        loading,
        drawerOpen,
        setDrawerOpen,
        quickBuyProduct,
        openQuickBuy,
        closeQuickBuy,
        addItem,
        updateQuantity,
        removeItem,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart deve ser usado dentro de CartProvider");
  return ctx;
}