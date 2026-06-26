import { ButtonLink } from "@/components/ui/Button";
import { products } from "@/lib/products";
import { Section, SectionHead, SectionSub } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { ShopAll } from "@/components/ui/ShopAll";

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
        <ProductCarousel>
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </ProductCarousel>
        <ShopAll>
          <ButtonLink href="/shop" variant="ghost">
            View all keepsakes
          </ButtonLink>
        </ShopAll>
      </div>
    </Section>
  );
}
