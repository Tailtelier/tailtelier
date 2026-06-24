"use client";

import Link from "next/link";
import { useCart } from "@/components/CartContext";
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
            <div className="cart-empty">
              <p>Your cart is empty — let&apos;s make something to remember.</p>
              <Link href="/shop" className="btn btn-primary">
                Browse keepsakes
              </Link>
            </div>
          ) : (
            <div className="cart-grid">
              <ul className="cart-items">
                {items.map((item) => (
                  <li className="cart-item" key={item.id}>
                    <div className="cart-item-main">
                      <h3>
                        <Link href={`/shop/${item.slug}`}>{item.name}</Link>
                      </h3>
                      <p className="cart-item-meta">{item.metal}</p>
                      {item.photo && (
                        <p className="cart-item-photo">Photo: {item.photo}</p>
                      )}
                      <button
                        className="cart-remove"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="cart-qty">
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
                    </div>
                    <div className="cart-item-price">
                      ${item.price * item.qty}
                    </div>
                  </li>
                ))}
              </ul>

              <aside className="cart-summary">
                <h3>Order summary</h3>
                <div className="summary-row">
                  <span>Subtotal ({count} items)</span>
                  <span>${subtotal}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>Free</span>
                </div>
                <div className="summary-row summary-total">
                  <span>Total</span>
                  <span>${subtotal}</span>
                </div>
                <button
                  className="btn btn-primary btn-lg cart-checkout"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {loading ? "Redirecting…" : "Checkout"}
                </button>
                {error && <p className="cart-error">{error}</p>}
                <button className="cart-clear" onClick={clear} disabled={loading}>
                  Clear cart
                </button>
              </aside>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
