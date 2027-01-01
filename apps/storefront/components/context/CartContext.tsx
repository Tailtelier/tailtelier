"use client";

import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_DESIGN_MODE,
  toDesignMode,
  type DesignMode,
} from "@tailtelier/shared/orders/design-mode";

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
  /** Empties the cart and resets the order-level settings to their defaults. */
  clear: () => void;
  /** The order-level design-confirmation choice ("preview" or "skip"). It
   *  applies to the whole order — every line in the cart — never to a single
   *  product. Persisted with the cart, and reset to the default whenever the
   *  cart empties (`clear` or removing the last item). Product pages mirror it
   *  and only write it here, after confirmation, when adding to cart. */
  designMode: DesignMode;
  setDesignMode: (mode: DesignMode) => void;
};

/** Items and the order-level design mode live in one state object so updates
 *  that touch both (emptying the cart) are atomic. */
type CartState = { items: CartItem[]; designMode: DesignMode };

const EMPTY_CART: CartState = { items: [], designMode: DEFAULT_DESIGN_MODE };

export const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "tailtelier-cart";
// Stored separately from the line items so carts persisted before this setting
// existed still load unchanged (and default to design preview).
const DESIGN_MODE_KEY = "tailtelier-design-mode";

export function CartProvider({ children }: { children: ReactNode }) {
  const [{ items, designMode }, setCart] = useState<CartState>(EMPTY_CART);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Load persisted cart once on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored: CartItem[] = JSON.parse(raw);
        setCart((prev) => ({ ...prev, items: stored }));
      }
    } catch {
      /* ignore malformed storage */
    }
    try {
      const stored = toDesignMode(localStorage.getItem(DESIGN_MODE_KEY));
      setCart((prev) => ({ ...prev, designMode: stored }));
    } catch {
      /* storage unavailable — keep the default */
    }
    setHydrated(true);
  }, []);

  // Persist on change (after initial hydration).
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(DESIGN_MODE_KEY, designMode);
    } catch {
      /* storage unavailable — the choice still applies for this session */
    }
  }, [designMode, hydrated]);

  const value = useMemo<CartContextValue>(() => {
    const setItems = (update: (prev: CartItem[]) => CartItem[]) =>
      setCart((prev) => ({ ...prev, items: update(prev.items) }));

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
      // Removing the last item empties the cart, which (like `clear`) starts
      // the next order from the default design experience. Removing one item
      // while others remain leaves the order's choice alone.
      removeItem: (id) =>
        setCart((prev) => {
          const next = prev.items.filter((p) => p.id !== id);
          return next.length === 0 ? EMPTY_CART : { ...prev, items: next };
        }),
      setQty: (id, qty) =>
        setItems((prev) =>
          prev
            .map((p) => (p.id === id ? { ...p, qty: Math.max(1, qty) } : p))
            .filter((p) => p.qty > 0)
        ),
      // A cleared cart (including after a successful checkout) starts the next
      // order from the default, so a past "skip" never carries over silently.
      clear: () => setCart(EMPTY_CART),
      designMode,
      setDesignMode: (mode) =>
        setCart((prev) => ({ ...prev, designMode: mode })),
    };
  }, [items, hydrated, drawerOpen, designMode]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
