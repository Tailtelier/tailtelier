import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { Section, SectionHead, SectionSub } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ProductCard } from "@/components/ProductCard";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { ShopAll } from "@/components/ui/ShopAll";
import { getLocalizedProducts } from "@/lib/products-i18n";

export async function Shop() {
  const locale = await getLocale();
  const t = await getTranslations("HomeShop");
  const products = await getLocalizedProducts(locale);
  return (
    <Section id="shop">
      <div className="container">
        <SectionHead>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h2>{t("title")}</h2>
          <SectionSub>{t("subtitle")}</SectionSub>
        </SectionHead>
        <ProductCarousel>
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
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
