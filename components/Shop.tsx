import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { products } from "@/lib/products";

export function Shop() {
  return (
    <section className="section" id="shop">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">The collection</p>
          <h2>Keepsakes for every kind of love</h2>
          <p className="section-sub">
            Choose a piece, upload a photo, and we&apos;ll handcraft the rest.
          </p>
        </div>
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
        <div className="shop-all">
          <ButtonLink href="/shop" variant="ghost">
            View all keepsakes
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
