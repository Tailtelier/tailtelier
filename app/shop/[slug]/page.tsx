import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products, getProduct } from "@/lib/products";
import { ProductBuyForm } from "@/components/ProductBuyForm";
import { Section, SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { RelatedSection } from "@/components/ui/ProductSections";
import { Medallion } from "@/components/Medallion";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, OG_IMAGE } from "@/lib/seo";
import { breadcrumbSchema, productSchema } from "@/lib/structured-data";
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
  if (!product) return { title: "Not found" };
  const canonical = `/shop/${product.slug}`;
  const description = `${product.tagline} Handcrafted from your pet's photo, engraved in solid metal — from $${product.priceFrom}.`;
  return {
    title: product.name,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${product.name} — Tailtelier`,
      description,
      url: absoluteUrl(canonical),
      type: "website",
      images: [{ url: OG_IMAGE, alt: product.name }],
    },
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
      <JsonLd data={productSchema(product)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: product.name, path: `/shop/${product.slug}` },
        ])}
      />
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
            {product.images && product.images.length > 0 ? (
              <ProductGallery
                images={product.images}
                icon={product.icon}
                tag="Engraved & hand-finished"
              />
            ) : (
              <Medallion icon={product.icon} tag="Engraved & hand-finished" />
            )}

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
          <ProductCarousel>
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </ProductCarousel>
        </div>
      </RelatedSection>
    </main>
  );
}
