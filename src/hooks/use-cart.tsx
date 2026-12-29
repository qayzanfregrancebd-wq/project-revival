import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { lineKey, MAX_QTY, type CartItem } from "@/lib/pricing";

interface CartState {
  items: CartItem[];
  count: number;
  coupon: string;
  ready: boolean;
  add: (productId: string, sizeId: string, name: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  setCoupon: (code: string) => void;
  clear: () => void;
}

const KEY = "qayzan-bag-v2";
const keyOf = (i: CartItem) => lineKey(i.productId, i.sizeId);
const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCouponState] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as { items?: unknown; coupon?: unknown };
      if (Array.isArray(raw.items))
        setItems(
          raw.items
            .filter(
              (i): i is CartItem =>
              typeof i === "object" && i !== null && typeof (i as CartItem).productId === "string" && typeof (i as CartItem).sizeId === "string" && Number.isFinite((i as CartItem).qty),
            )
            .map((i) => ({ productId: i.productId, sizeId: i.sizeId, qty: i.qty })),
        );
      if (typeof raw.coupon === "string") setCouponState(raw.coupon);
    } catch {
      /* empty bag */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ items, coupon }));
  }, [items, coupon, ready]);

  const bump = useCallback((prev: CartItem[], productId: string, sizeId: string, qty: number) => {
    const key = lineKey(productId, sizeId);
    if (prev.some((i) => keyOf(i) === key))
      return prev.map((i) => (keyOf(i) === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
    return [...prev, { productId, sizeId, qty: Math.min(MAX_QTY, qty) }];
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      coupon,
      ready,
      count: items.reduce((s, i) => s + i.qty, 0),
      add: (productId, sizeId, name, qty = 1) => {
        setItems((prev) => bump(prev, productId, sizeId, qty));
        toast.success(`${name} added to your bag`);
      },
      setQty: (key, qty) =>
        setItems((prev) =>
          qty <= 0 ? prev.filter((i) => keyOf(i) !== key) : prev.map((i) => (keyOf(i) === key ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
        ),
      remove: (key) => setItems((prev) => prev.filter((i) => keyOf(i) !== key)),
      setCoupon: (code) => setCouponState(code.trim().toUpperCase().slice(0, 40)),
      clear: () => {
        setItems([]);
        setCouponState("");
      },
    }),
    [items, coupon, ready, bump],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
