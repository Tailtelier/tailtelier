import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SectionHead, SectionSub } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ShopHero, ShopList } from "@/components/ui/ShopSections";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/seo";
import { breadcrumbSchema, productSchema } from "@/lib/structured-data";
import { getLocalizedProducts } from "@/lib/products-i18n";
import { alternatesFor } from "@/lib/i18n/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("shop.title"),
    description: t("shop.description"),
    alternates: alternatesFor("/shop"),
    openGraph: {
      title: t("shop.ogTitle"),
      description: t("shop.description"),
      url: absoluteUrl(alternatesFor("/shop").languages[locale] ?? "/shop"),
      type: "website",
    },
  };
}

export default async function ShopPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Shop");
  const tCommon = await getTranslations("Common");
  const products = await getLocalizedProducts(locale);

  return (
    <main>
      <JsonLd
        data={breadcrumbSchema([
          { name: tCommon("home"), path: "/" },
          { name: tCommon("shop"), path: "/shop" },
        ])}
      />
      {products.map((product) => (
        <JsonLd key={product.slug} data={productSchema(product)} />
      ))}
      <ShopHero>
        <div className="container">
          <Breadcrumb aria-label={t("breadcrumbAriaLabel")}>
            <Link href="/">{tCommon("home")}</Link>
            <span>/</span>
            <span>{tCommon("shop")}</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <h1>{t("title")}</h1>
            <SectionSub>{t("subtitle")}</SectionSub>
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
