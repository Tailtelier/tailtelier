import { getLocale } from "next-intl/server";
import { ShopShowcase } from "@/components/ShopShowcase";
import { getLocalizedProducts } from "@/lib/products-i18n";

export async function Shop() {
  const locale = await getLocale();
  const products = await getLocalizedProducts(locale);
  return <ShopShowcase products={products} />;
}
