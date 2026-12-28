import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/context/CartContext";
import { useCart } from "@/components/hooks/useCart";

const wrapper = ({ children }: { children: ReactNode }) => (
  <CartProvider>{children}</CartProvider>
);

function setup() {
  return renderHook(() => useCart(), { wrapper });
}

const collarTag = {
  slug: "collar-tags",
  name: "Pet Collar Tags",
  metal: "Stainless steel",
  price: 49,
};

beforeEach(() => {
  localStorage.clear();
});

describe("useCart", () => {
  it("throws when used outside a CartProvider", () => {
    expect(() => renderHook(() => useCart())).toThrow(
      "useCart must be used within a CartProvider"
    );
  });

  it("adds a new line with a slug+metal id and qty 1", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toMatchObject({
      id: "collar-tags-Stainless steel",
      slug: "collar-tags",
      qty: 1,
    });
  });

  it("increments qty (and overrides photo) when the same line is added again", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));
    act(() => result.current.addItem({ ...collarTag, photo: "buddy.jpg" }));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].qty).toBe(2);
    expect(result.current.items[0].photo).toBe("buddy.jpg");
  });

  it("treats different metals as separate lines", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));
    act(() => result.current.addItem({ ...collarTag, metal: "Sterling silver" }));

    expect(result.current.items).toHaveLength(2);
  });

  it("computes count and subtotal across lines", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag)); // qty 1 @ 49
    act(() => result.current.addItem(collarTag)); // qty 2 @ 49
    act(() =>
      result.current.addItem({ ...collarTag, metal: "Sterling silver", price: 59 })
    );

    expect(result.current.count).toBe(3);
    expect(result.current.subtotal).toBe(2 * 49 + 59);
  });

  it("clamps setQty to a minimum of 1", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));
    const id = result.current.items[0].id;

    act(() => result.current.setQty(id, 5));
    expect(result.current.items[0].qty).toBe(5);

    act(() => result.current.setQty(id, -3));
    expect(result.current.items[0].qty).toBe(1);
  });

  it("removeItem and clear empty the cart", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));
    act(() => result.current.addItem({ ...collarTag, metal: "Sterling silver" }));

    act(() => result.current.removeItem("collar-tags-Stainless steel"));
    expect(result.current.items).toHaveLength(1);

    act(() => result.current.clear());
    expect(result.current.items).toHaveLength(0);
  });

  it("applies back-to-back removals in one batch and resets the design mode", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));
    act(() => result.current.addItem({ ...collarTag, metal: "Sterling silver" }));
    act(() => result.current.setDesignMode("skip"));

    // Both calls run before a re-render, so neither may rely on stale items.
    act(() => {
      result.current.removeItem("collar-tags-Stainless steel");
      result.current.removeItem("collar-tags-Sterling silver");
    });

    expect(result.current.items).toEqual([]);
    expect(result.current.designMode).toBe("preview");
  });

  it("opens the drawer when an item is added, and closeDrawer shuts it", () => {
    const { result } = setup();
    expect(result.current.drawerOpen).toBe(false);

    act(() => result.current.addItem(collarTag));
    expect(result.current.drawerOpen).toBe(true);

    act(() => result.current.closeDrawer());
    expect(result.current.drawerOpen).toBe(false);

    act(() => result.current.openDrawer());
    expect(result.current.drawerOpen).toBe(true);
  });

  it("persists the cart to localStorage", () => {
    const { result } = setup();
    act(() => result.current.addItem(collarTag));

    const stored = JSON.parse(localStorage.getItem("tailtelier-cart") ?? "[]");
    expect(stored).toHaveLength(1);
    expect(stored[0].slug).toBe("collar-tags");
  });

  it("re-hydrates from localStorage on mount", () => {
    localStorage.setItem(
      "tailtelier-cart",
      JSON.stringify([{ ...collarTag, id: "collar-tags-Stainless steel", qty: 4 }])
    );

    const { result } = setup();
    expect(result.current.items).toHaveLength(1);
    expect(result.current.count).toBe(4);
  });

  it("ignores malformed storage without throwing", () => {
    localStorage.setItem("tailtelier-cart", "{not valid json");
    const { result } = setup();
    expect(result.current.items).toEqual([]);
  });
});
