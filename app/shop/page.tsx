import type { Metadata } from "next";
import Link from "next/link";
import { products } from "@/lib/products";

export const metadata: Metadata = {
  title: "Shop — Tailtelier Pet Keepsakes",
  description:
    "Browse handcrafted pet keepsakes: collar tags, keychains, necklaces, and bracelets, each engraved in solid metal from your pet's photo.",
};

export default function ShopPage() {
  return (
    <main>
      <section className="section shop-hero">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Shop</span>
          </nav>
          <div className="section-head section-head-left">
            <p className="eyebrow">The collection</p>
            <h1>Keepsakes for every kind of love</h1>
            <p className="section-sub">
              Every piece is engraved from your photo and finished by hand. Pick
              a favorite to start.
            </p>
          </div>
        </div>
      </section>

      <section className="section shop-list">
        <div className="container">
          <div className="product-grid">
            {products.map((p) => (
              <Link
                className="product-card"
                key={p.slug}
                href={`/shop/${p.slug}`}
                data-reveal
              >
                <div className="product-img">{p.icon}</div>
                <h3>{p.name}</h3>
                <p>{p.tagline}</p>
                <div className="product-meta">
                  <span className="price">from ${p.priceFrom}</span>
                  <span className="link-arrow">Customize →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
