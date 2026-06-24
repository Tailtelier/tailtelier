"use client";

import Link from "next/link";
import { useCart } from "@/components/CartContext";
import {
  CartCheckout,
  CartClear,
  CartEmpty,
  CartError,
  CartGrid,
  CartItem,
  CartItemMain,
  CartItemMeta,
  CartItemPhoto,
  CartItemPrice,
  CartItems,
  CartQty,
  CartRemove,
  CartSummary,
  SummaryRow,
  SummaryTotal,
} from "@/components/Cart";
import { useCheckout } from "@/lib/trpc/use-checkout";

export default function CartPage() {
  const { items, subtotal, count, setQty, removeItem, clear } = useCart();
  const { checkout, loading, error } = useCheckout();

  async function handleCheckout() {
    const url = await checkout({
      items: items.map((i) => ({
        slug: i.slug,
        metal: i.metal,
        qty: i.qty,
        photo: i.photo,
      })),
    });
    if (url) window.location.href = url; // redirect to Stripe-hosted checkout
  }

  return (
    <main>
      <section className="section">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>Cart</span>
          </nav>
          <div className="section-head section-head-left">
            <p className="eyebrow">Your bag</p>
            <h1>Shopping cart</h1>
          </div>

          {count === 0 ? (
            <CartEmpty>
              <p>Your cart is empty — let&apos;s make something to remember.</p>
              <Link href="/shop" className="btn btn-primary">
                Browse keepsakes
              </Link>
            </CartEmpty>
          ) : (
            <CartGrid>
              <CartItems>
                {items.map((item) => (
                  <CartItem key={item.id}>
                    <CartItemMain>
                      <h3>
                        <Link href={`/shop/${item.slug}`}>{item.name}</Link>
                      </h3>
                      <CartItemMeta>{item.metal}</CartItemMeta>
                      {item.photo && (
                        <CartItemPhoto>Photo: {item.photo}</CartItemPhoto>
                      )}
                      <CartRemove onClick={() => removeItem(item.id)}>
                        Remove
                      </CartRemove>
                    </CartItemMain>
                    <CartQty>
                      <button
                        aria-label="Decrease quantity"
                        onClick={() => setQty(item.id, item.qty - 1)}
                      >
                        −
                      </button>
                      <span>{item.qty}</span>
                      <button
                        aria-label="Increase quantity"
                        onClick={() => setQty(item.id, item.qty + 1)}
                      >
                        +
                      </button>
                    </CartQty>
                    <CartItemPrice>${item.price * item.qty}</CartItemPrice>
                  </CartItem>
                ))}
              </CartItems>

              <CartSummary>
                <h3>Order summary</h3>
                <SummaryRow>
                  <span>Subtotal ({count} items)</span>
                  <span>${subtotal}</span>
                </SummaryRow>
                <SummaryRow>
                  <span>Shipping</span>
                  <span>Free</span>
                </SummaryRow>
                <SummaryTotal>
                  <span>Total</span>
                  <span>${subtotal}</span>
                </SummaryTotal>
                <CartCheckout
                  className="btn btn-primary btn-lg"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {loading ? "Redirecting…" : "Checkout"}
                </CartCheckout>
                {error && <CartError>{error}</CartError>}
                <CartClear onClick={clear} disabled={loading}>
                  Clear cart
                </CartClear>
              </CartSummary>
            </CartGrid>
          )}
        </div>
      </section>
    </main>
  );
}
