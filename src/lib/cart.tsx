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
import { lineKey as computeKey } from "./dishes";

export type CartLine = { id: string; qty: number; addons: string[] };

export function keyOf(l: Pick<CartLine, "id" | "addons">): string {
  return computeKey(l.id, l.addons);
}

type CartCtx = {
  lines: CartLine[];
  count: number;
  isOpen: boolean;
  opens: number;
  openCart: () => void;
  closeCart: () => void;
  add: (id: string, qty?: number, addons?: string[]) => void;
  remove: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "tbt-cart-v1";
const OPENS_KEY = "tbt-opens-v1";

function normalize(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((l): CartLine | null => {
      if (!l || typeof l !== "object") return null;
      const o = l as { id?: unknown; qty?: unknown; addons?: unknown };
      if (typeof o.id !== "string" || o.id.length === 0) return null;
      if (typeof o.qty !== "number" || !Number.isFinite(o.qty)) return null;
      const addons = Array.isArray(o.addons)
        ? [...new Set(o.addons.filter((a): a is string => typeof a === "string" && !!a))].sort()
        : [];
      return { id: o.id, qty: Math.min(20, Math.max(1, Math.floor(o.qty))), addons };
    })
    .filter((l): l is CartLine => l !== null && keyOf(l) !== "");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? normalize(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);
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
    }
  }, [lines]);

  const add = useCallback((id: string, qty = 1, addons: string[] = []) => {
    const cleaned = [
      ...new Set(addons.filter((a) => typeof a === "string" && !!a)),
    ].sort();
    const target = computeKey(id, cleaned);
    setLines((prev) => {
      const found = prev.find((l) => keyOf(l) === target);
      if (found)
        return prev.map((l) =>
          keyOf(l) === target ? { ...l, qty: Math.min(20, l.qty + qty) } : l
        );
      return [...prev, { id, qty: Math.min(20, qty), addons: cleaned }];
    });
  }, []);

  const remove = useCallback(
    (key: string) =>
      setLines((prev) => prev.filter((l) => keyOf(l) !== key)),
    []
  );

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => keyOf(l) !== key)
        : prev.map((l) =>
            keyOf(l) === key ? { ...l, qty: Math.min(20, qty) } : l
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
