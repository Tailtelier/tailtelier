import { getTranslations } from "next-intl/server";
import { products, getProduct, type Product } from "@/lib/products";
import { routing } from "@/i18n/routing";

// Locale-aware product resolution. The English copy in `lib/products.tsx` stays
// authoritative (and is what the unit tests assert against); for other locales
// we overlay translated display strings from the `product.<slug>` namespace in
// the message catalogs, keeping the non-translatable structure (slug, price,
// image sources, icon) from the data file.
//
// Server-only: these read the active locale's messages via getTranslations.

type ProductTranslator = Awaited<ReturnType<typeof getTranslations>>;

function localize(product: Product, t: ProductTranslator): Product {
  const base = product.slug;
  const alts = t.raw(`${base}.alts`) as string[] | undefined;
  return {
    ...product,
    name: t(`${base}.name`),
    tagline: t(`${base}.tagline`),
    description: t.raw(`${base}.description`) as string[],
    highlights: t.raw(`${base}.highlights`) as string[],
    metals: t.raw(`${base}.metals`) as string[],
    images: product.images?.map((img, i) => ({
      ...img,
      alt: alts?.[i] ?? img.alt,
    })),
  };
}

export async function getLocalizedProducts(locale: string): Promise<Product[]> {
  if (locale === routing.defaultLocale) return products;
  const t = await getTranslations({ locale, namespace: "product" });
  return products.map((p) => localize(p, t));
}

export async function getLocalizedProduct(
  slug: string,
  locale: string
): Promise<Product | undefined> {
  const product = getProduct(slug);
  if (!product) return undefined;
  if (locale === routing.defaultLocale) return product;
  const t = await getTranslations({ locale, namespace: "product" });
  return localize(product, t);
}
