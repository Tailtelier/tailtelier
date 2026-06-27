"use client";

import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  id: string; // slug + metal, identifies a unique line
  slug: string;
  name: string;
  metal: string;
  price: number;
  qty: number;
  /** The uploaded photo's file name (sent to checkout). */
  photo?: string;
  /** A small downscaled thumbnail data URL for showing a preview in the cart.
   *  Kept tiny so it fits in localStorage; not sent to checkout. */
  photoPreview?: string;
  /** Public URL of the uploaded photo in Blob storage. Sent to checkout so the
   *  studio can retrieve the real image; absent when storage isn't configured. */
  photoUrl?: string;
};

export type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  /** True once the persisted cart has been loaded from localStorage. Consumers
   *  that mutate the cart on mount (e.g. clearing it after checkout) must wait
   *  for this, or hydration will clobber their change. */
  hydrated: boolean;
  /** Whether the cart drawer (the only cart surface) is open. `addItem` opens
   *  it automatically so customers see what they just added. */
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "id" | "qty">) => void;
  removeItem: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "tailtelier-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Load persisted cart once on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore malformed storage */
    }
    setHydrated(true);
  }, []);

  // Persist on change (after initial hydration).
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const value = useMemo<CartContextValue>(() => {
    const addItem: CartContextValue["addItem"] = (item) => {
      const id = `${item.slug}-${item.metal}`;
      setItems((prev) => {
        const existing = prev.find((p) => p.id === id);
        if (existing) {
          return prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  qty: p.qty + 1,
                  photo: item.photo ?? p.photo,
                  photoPreview: item.photoPreview ?? p.photoPreview,
                  photoUrl: item.photoUrl ?? p.photoUrl,
                }
              : p
          );
        }
        return [...prev, { ...item, id, qty: 1 }];
      });
      // Surface the cart drawer so the customer sees what they just added.
      setDrawerOpen(true);
    };

    return {
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((n, i) => n + i.qty * i.price, 0),
      hydrated,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      addItem,
      removeItem: (id) => setItems((prev) => prev.filter((p) => p.id !== id)),
      setQty: (id, qty) =>
        setItems((prev) =>
          prev
            .map((p) => (p.id === id ? { ...p, qty: Math.max(1, qty) } : p))
            .filter((p) => p.qty > 0)
        ),
      clear: () => setItems([]),
    };
  }, [items, hydrated, drawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
