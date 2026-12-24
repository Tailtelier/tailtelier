import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { products, getProduct } from "@/lib/products";
import { getLocalizedProduct, getLocalizedProducts } from "@/lib/products-i18n";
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
import { alternatesFor } from "@/lib/i18n/alternates";
import {
  DetailGrid,
  DetailInfo,
  DetailTagline,
  DetailPrice,
  DetailCopy,
  DetailHighlights,
} from "@/components/ui/ProductDetail";

type Params = { locale: string; slug: string };

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "productDetail" });
  const product = await getLocalizedProduct(slug, locale);
  if (!product) return { title: t("notFound") };
  const canonical = `/shop/${product.slug}`;
  const description = t("metaDescription", {
    tagline: product.tagline,
    price: product.priceFrom,
  });
  return {
    title: product.name,
    description,
    alternates: alternatesFor(canonical),
    openGraph: {
      title: t("ogTitleSuffix", { name: product.name }),
      description,
      url: absoluteUrl(alternatesFor(canonical).languages[locale] ?? canonical),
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
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!getProduct(slug)) notFound();

  const product = (await getLocalizedProduct(slug, locale))!;
  const t = await getTranslations();
  const allProducts = await getLocalizedProducts(locale);
  const related = allProducts.filter((p) => p.slug !== product.slug).slice(0, 3);

  return (
    <main>
      <JsonLd data={productSchema(product)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: t("common.home"), path: "/" },
          { name: t("common.shop"), path: "/shop" },
          { name: product.name, path: `/shop/${product.slug}` },
        ])}
      />
      <Section>
        <div className="container">
          <Breadcrumb aria-label={t("productDetail.breadcrumbAriaLabel")}>
            <Link href="/">{t("common.home")}</Link>
            <span>/</span>
            <Link href="/shop">{t("common.shop")}</Link>
            <span>/</span>
            <span>{product.name}</span>
          </Breadcrumb>

          <DetailGrid>
            {product.images && product.images.length > 0 ? (
              <ProductGallery
                images={product.images}
                icon={product.icon}
                tag={t("productDetail.medallionTag")}
              />
            ) : (
              <Medallion icon={product.icon} tag={t("productDetail.medallionTag")} />
            )}

            <DetailInfo>
              <Eyebrow>{t("productDetail.eyebrow")}</Eyebrow>
              <h1>{product.name}</h1>
              <DetailTagline>{product.tagline}</DetailTagline>
              <DetailPrice>
                {t("productDetail.priceFrom")} <strong>${product.priceFrom}</strong>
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
            <Eyebrow>{t("productDetail.relatedEyebrow")}</Eyebrow>
            <h2>{t("productDetail.relatedTitle")}</h2>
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
