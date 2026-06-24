import type { Metadata } from "next";
import Link from "next/link";
import { products } from "@/lib/products";
import { SectionHead, SectionSub } from "@/components/Section";
import { Eyebrow } from "@/components/Eyebrow";
import { ShopHero, ShopList } from "@/components/ShopSections";

export const metadata: Metadata = {
  title: "Shop — Tailtelier Pet Keepsakes",
  description:
    "Browse handcrafted pet keepsakes: collar tags, keychains, necklaces, and bracelets, each engraved in solid metal from your pet's photo.",
};

export default function ShopPage() {
  return (
    <main>
      <ShopHero>
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Shop</span>
          </nav>
          <SectionHead $align="left">
            <Eyebrow>The collection</Eyebrow>
            <h1>Keepsakes for every kind of love</h1>
            <SectionSub>
              Every piece is engraved from your photo and finished by hand. Pick
              a favorite to start.
            </SectionSub>
          </SectionHead>
        </div>
      </ShopHero>

      <ShopList>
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
      </ShopList>
    </main>
  );
}
