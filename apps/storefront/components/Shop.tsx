import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHead, SectionSub } from "@/components/ui/Section";
import { HomeShopSection } from "@/components/ui/ShopSections";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { ShopAll } from "@/components/ui/ShopAll";
import { getLocalizedProducts } from "@/lib/products-i18n";

export async function Shop() {
  const locale = await getLocale();
  const t = await getTranslations("homeShop");
  const products = await getLocalizedProducts(locale);
  return (
    <HomeShopSection id="shop">
      <div className="container">
        <SectionHead $align="left">
          <h2>{t("title")}</h2>
          <SectionSub>{t("subtitle")}</SectionSub>
        </SectionHead>
        <ProductCarousel>
          {products.map((p, idx) => (
            <ProductCard
              key={p.slug}
              product={p}
              indexNum={String(idx + 1).padStart(2, "0")}
            />
          ))}
        </ProductCarousel>
        <ShopAll>
          <ButtonLink href="/shop" variant="ghost">
            {t("viewAll")}
          </ButtonLink>
        </ShopAll>
      </div>
    </HomeShopSection>
  );
}
