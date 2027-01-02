import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { ProductCard } from "@/components/ProductCard";
import { ShopHeaderBar } from "@/components/ShopHeaderBar";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { ShopAll } from "@/components/ui/ShopAll";
import { getLocalizedProducts } from "@/lib/products-i18n";

export async function Shop() {
  const locale = await getLocale();
  const t = await getTranslations("homeShop");
  const products = await getLocalizedProducts(locale);
  return (
    <Section id="shop">
      <div className="container">
        <ShopHeaderBar title={t("title")} subtitle={t("subtitle")} />
        <ProductCarousel>
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} showMetalPreview />
          ))}
        </ProductCarousel>
        <ShopAll>
          <ButtonLink href="/shop" variant="ghost">
            {t("viewAll")}
          </ButtonLink>
        </ShopAll>
      </div>
    </Section>
  );
}
