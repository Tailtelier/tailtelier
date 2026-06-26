import type { Metadata } from "next";
import Link from "next/link";
import { products } from "@/lib/products";
import { SectionHead, SectionSub } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ShopHero, ShopList } from "@/components/ui/ShopSections";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/seo";
import { breadcrumbSchema, productSchema } from "@/lib/structured-data";

const SHOP_DESCRIPTION =
  "Browse handcrafted pet keepsakes: collar tags, keychains, necklaces, and bracelets, each engraved in solid metal from your pet's photo.";

export const metadata: Metadata = {
  title: "Shop Pet Keepsakes",
  description: SHOP_DESCRIPTION,
  alternates: { canonical: "/shop" },
  openGraph: {
    title: "Shop Pet Keepsakes — Tailtelier",
    description: SHOP_DESCRIPTION,
    url: absoluteUrl("/shop"),
    type: "website",
  },
};

export default function ShopPage() {
  return (
    <main>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ])}
      />
      {products.map((product) => (
        <JsonLd key={product.slug} data={productSchema(product)} />
      ))}
      <ShopHero>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Shop</span>
          </Breadcrumb>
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
          <ProductCarousel>
            {products.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </ProductCarousel>
        </div>
      </ShopList>
    </main>
  );
}
