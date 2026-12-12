"use client";

import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";

export type CartItem = {
  productId: string;
  name: string;
  weight: number;
  quantity: number;
  cutPreference: string;
  pricePaise: number;
  notes?: string;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: string, weight: number) => void;
  setQuantity: (productId: string, weight: number, quantity: number) => void;
  clear: () => void;
  itemCount: number;
  itemTotalPaise: number;
};

const CartContext = createContext<CartContextValue | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.productId === "string"
    && typeof item.name === "string"
    && typeof item.weight === "number"
    && Number.isFinite(item.weight)
    && item.weight > 0
    && typeof item.quantity === "number"
    && Number.isInteger(item.quantity)
    && item.quantity > 0
    && typeof item.cutPreference === "string"
    && typeof item.pricePaise === "number"
    && Number.isInteger(item.pricePaise)
    && item.pricePaise >= 0
    && (item.notes === undefined || typeof item.notes === "string");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("bismillah-cart");
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (!Array.isArray(parsed) || !parsed.every(isCartItem)) {
            throw new Error("Saved cart data has an invalid shape.");
          }
          setItems(parsed);
        }
      } catch (error) {
        console.error("Could not restore the saved cart.", error);
        localStorage.removeItem("bismillah-cart");
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("bismillah-cart", JSON.stringify(items));
    } catch (error) {
      console.error("Could not save the cart in this browser.", error);
    }
  }, [items, hydrated]);

  function addItem(item: Omit<CartItem, "quantity">) {
    setItems((current) => {
      const index = current.findIndex((entry) => entry.productId === item.productId && entry.weight === item.weight);
      if (index >= 0) return current.map((entry, i) => i === index ? { ...entry, quantity: entry.quantity + 1 } : entry);
      return [...current, { ...item, quantity: 1 }];
    });
  }

  function removeItem(productId: string, weight: number) {
    setItems((current) => current.filter((entry) => !(entry.productId === productId && entry.weight === weight)));
  }

  function setQuantity(productId: string, weight: number, quantity: number) {
    setItems((current) => quantity <= 0
      ? current.filter((entry) => !(entry.productId === productId && entry.weight === weight))
      : current.map((entry) => entry.productId === productId && entry.weight === weight ? { ...entry, quantity } : entry));
  }

  const value = useMemo(() => ({
    items,
    addItem,
    removeItem,
    setQuantity,
    clear: () => setItems([]),
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    itemTotalPaise: items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0),
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
