"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartLine = { id: string; qty: number };

type CartCtx = {
  lines: CartLine[];
  count: number;
  isOpen: boolean;
  /** Increments on every open — lets UI vary per visit. */
  opens: number;
  openCart: () => void;
  closeCart: () => void;
  add: (id: string, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "tbt-cart-v1";
const OPENS_KEY = "tbt-opens-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as CartLine[]) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  // Persists across visits (localStorage) so every open — today, tomorrow,
  // next week — deals a fresh quote/layout instead of resetting to zero.
  const [opens, setOpens] = useState(() => {
    if (typeof window === "undefined") return 0;
    try {
      return Number(localStorage.getItem(OPENS_KEY) ?? 0) || 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines]);

  const add = useCallback((id: string, qty = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.id === id);
      if (found)
        return prev.map((l) =>
          l.id === id ? { ...l, qty: Math.min(20, l.qty + qty) } : l
        );
      return [...prev, { id, qty: Math.min(20, qty) }];
    });
  }, []);

  const remove = useCallback(
    (id: string) => setLines((prev) => prev.filter((l) => l.id !== id)),
    []
  );

  const setQty = useCallback((id: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.id !== id)
        : prev.map((l) =>
            l.id === id ? { ...l, qty: Math.min(20, qty) } : l
          )
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const openCart = useCallback(() => {
    setOpens((o) => {
      const n = (o + 1) % 100000;
      try {
        localStorage.setItem(OPENS_KEY, String(n));
      } catch {
        /* ignore */
      }
      return n;
    });
    setIsOpen(true);
  }, []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      isOpen,
      opens,
      openCart,
      closeCart,
      add,
      remove,
      setQty,
      clear,
    }),
    [lines, isOpen, opens, openCart, closeCart, add, remove, setQty, clear]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
