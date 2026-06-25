import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products, getProduct } from "@/lib/products";
import { ProductBuyForm } from "@/components/ProductBuyForm";
import { Section, SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { RelatedSection } from "@/components/ui/ProductSections";
import { Medallion } from "@/components/Medallion";
import { ProductGrid, ProductCard } from "@/components/ProductCard";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import {
  DetailGrid,
  DetailInfo,
  DetailTagline,
  DetailPrice,
  DetailCopy,
  DetailHighlights,
} from "@/components/ui/ProductDetail";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Not found — Tailtelier" };
  return {
    title: `${product.name} — Tailtelier`,
    description: product.tagline,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const related = products.filter((p) => p.slug !== product.slug).slice(0, 3);

  return (
    <main>
      <Section>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>{product.name}</span>
          </Breadcrumb>

          <DetailGrid>
            <Medallion icon={product.icon} tag="Engraved & hand-finished" />

            <DetailInfo>
              <Eyebrow>Tailtelier keepsake</Eyebrow>
              <h1>{product.name}</h1>
              <DetailTagline>{product.tagline}</DetailTagline>
              <DetailPrice>
                from <strong>${product.priceFrom}</strong>
              </DetailPrice>

              {product.description.map((para, i) => (
                <DetailCopy key={i}>{para}</DetailCopy>
              ))}

              <ProductBuyForm
                slug={product.slug}
                name={product.name}
                price={product.priceFrom}
                metals={product.metals}
              />

              <DetailHighlights>
                {product.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </DetailHighlights>
            </DetailInfo>
          </DetailGrid>
        </div>
      </Section>

      <RelatedSection>
        <div className="container">
          <SectionHead $align="left">
            <Eyebrow>Keep exploring</Eyebrow>
            <h2>More keepsakes</h2>
          </SectionHead>
          <ProductGrid>
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </ProductGrid>
        </div>
      </RelatedSection>
    </main>
  );
}
