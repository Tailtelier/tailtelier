import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products, getProduct } from "@/lib/products";
import { ProductBuyForm } from "@/components/ProductBuyForm";
import { Section, SectionHead } from "@/components/Section";
import { Eyebrow } from "@/components/Eyebrow";
import { RelatedSection } from "@/components/ProductSections";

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
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>{product.name}</span>
          </nav>

          <div className="detail-grid">
            <div className="detail-art" aria-hidden="true">
              <div className="detail-medallion">{product.icon}</div>
              <span className="medallion-tag">Engraved &amp; hand-finished</span>
            </div>

            <div className="detail-info">
              <Eyebrow>Tailtelier keepsake</Eyebrow>
              <h1>{product.name}</h1>
              <p className="detail-tagline">{product.tagline}</p>
              <p className="detail-price">
                from <strong>${product.priceFrom}</strong>
              </p>

              {product.description.map((para, i) => (
                <p className="detail-copy" key={i}>
                  {para}
                </p>
              ))}

              <ProductBuyForm
                slug={product.slug}
                name={product.name}
                price={product.priceFrom}
                metals={product.metals}
              />

              <ul className="detail-highlights">
                {product.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      <RelatedSection>
        <div className="container">
          <SectionHead $align="left">
            <Eyebrow>Keep exploring</Eyebrow>
            <h2>More keepsakes</h2>
          </SectionHead>
          <div className="product-grid">
            {related.map((p) => (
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
      </RelatedSection>
    </main>
  );
}
