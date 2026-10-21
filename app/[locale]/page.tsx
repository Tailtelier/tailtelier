import { ProofHero } from "@/components/ProofHero";
import { Edition, type EditionPiece } from "@/components/Edition";
import { ProofRitual } from "@/components/ProofRitual";
import { Studio } from "@/components/Studio";
import { Memorial } from "@/components/Memorial";
import { Faq } from "@/components/Faq";
import { ProofClose } from "@/components/ProofClose";
import { JsonLd } from "@/components/JsonLd";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { faqSchema } from "@/lib/structured-data";
import { FAQS } from "@/lib/faq";
import { getLocalizedProducts } from "@/lib/products-i18n";

// The photograph each piece hangs on the drying line with, in hanging order.
// Necklaces lead: for someone keeping a pet close, it is the piece worn nearest.
const EDITION: { slug: string; src: string }[] = [
  { slug: "necklaces", src: "/necklaces/silhouette-dog-silver-studio.jpg" },
  { slug: "collar-tags", src: "/collar-tags/peanut-disc-brown-collar.jpg" },
  { slug: "keychains", src: "/keychains/heart-tyrese-cat-lifestyle.jpg" },
  { slug: "bracelets", src: "/bracelets/retriever-charm-wrist-gold.jpg" },
];

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tFaq = await getTranslations("faq");
  const faqItems = FAQS.map((f) => ({
    q: tFaq(`items.${f.key}.q`),
    a: tFaq(`items.${f.key}.a`),
  }));
  const products = await getLocalizedProducts(locale);

  const pieces: EditionPiece[] = EDITION.flatMap(({ slug, src }) => {
    const product = products.find((p) => p.slug === slug);
    if (!product) return [];
    const alt = product.images?.find((img) => img.src === src)?.alt ?? product.name;
    return [
      {
        slug,
        name: product.name,
        tagline: product.tagline,
        priceFrom: product.priceFrom,
        image: { src, alt },
      },
    ];
  });

  return (
    <main>
      <JsonLd data={faqSchema(faqItems)} />
      <ProofHero
        pieces={products.map(({ slug, name, priceFrom }) => ({ slug, name, priceFrom }))}
      />
      <Edition pieces={pieces} />
      <ProofRitual />
      <Studio />
      <Memorial />
      <Faq />
      <ProofClose />
    </main>
  );
}
