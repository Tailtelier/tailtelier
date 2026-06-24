import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { products } from "@/lib/products";
import { Section, SectionHead, SectionSub } from "@/components/Section";
import { Eyebrow } from "@/components/Eyebrow";

export function Shop() {
  return (
    <Section id="shop">
      <div className="container">
        <SectionHead>
          <Eyebrow>The collection</Eyebrow>
          <h2>Keepsakes for every kind of love</h2>
          <SectionSub>
            Choose a piece, upload a photo, and we&apos;ll handcraft the rest.
          </SectionSub>
        </SectionHead>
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
    </Section>
  );
}
