import { HomeHero } from "@/components/HomeHero";
import { HomePieces, type HomePiece } from "@/components/HomePieces";
import { HomeTurntable } from "@/components/HomeTurntable";
import { HomeHow } from "@/components/HomeHow";
import { HomeStudio } from "@/components/HomeStudio";
import { HomeMemorial } from "@/components/HomeMemorial";
import { Faq } from "@/components/Faq";
import { HomeClose } from "@/components/HomeClose";
import { JsonLd } from "@/components/JsonLd";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { faqSchema } from "@/lib/structured-data";
import { FAQS } from "@/lib/faq";
import { getLocalizedProducts } from "@/lib/products-i18n";

// The photograph each piece is shown with on the home page.
const PIECE_PHOTOS: Record<string, string> = {
  necklaces: "/necklaces/heart-bonnie-silver.png",
  "collar-tags": "/collar-tags/peanut-disc-pair-collar.jpg",
  keychains: "/keychains/circle-charlie-studio.jpg",
  bracelets: "/bracelets/circle-lucas-silver-studio.jpg",
};

// Necklaces lead: for someone keeping a pet close, it is the piece worn nearest.
const PIECE_ORDER = ["necklaces", "keychains", "bracelets", "collar-tags"];

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tFaq = await getTranslations("faq");
  const tHome = await getTranslations("home");
  const faqItems = FAQS.map((f) => ({
    q: tFaq(`items.${f.key}.q`),
    a: tFaq(`items.${f.key}.a`),
  }));
  const products = await getLocalizedProducts(locale);

  // Every photo on the page is one of the studio's catalog shots; reuse the
  // catalog's (localized) alt text for it.
  const photo = (src: string) => {
    for (const p of products) {
      const img = p.images?.find((i) => i.src === src);
      if (img) return { src, alt: img.alt };
    }
    return { src, alt: "" };
  };

  const pieces: HomePiece[] = PIECE_ORDER.flatMap((slug) => {
    const product = products.find((p) => p.slug === slug);
    if (!product) return [];
    return [
      {
        slug,
        name: product.name,
        priceFrom: product.priceFrom,
        image: photo(PIECE_PHOTOS[slug]),
      },
    ];
  });

  return (
    <main>
      <JsonLd data={faqSchema(faqItems)} />
      <HomeHero
        main={photo("/necklaces/silhouette-dog-silver-studio.jpg")}
        second={photo("/keychains/heart-tyrese-cat-lifestyle.jpg")}
      />
      <HomePieces pieces={pieces} />
      <HomeTurntable />
      <HomeHow alt={photo("/bracelets/corgi-charm-wrist-silver.jpg").alt} />
      <HomeStudio
        macroAlt={tHome("studio.macroAlt")}
        pairAlt={photo("/necklaces/heart-outline-dog-materials.jpg").alt}
      />
      <HomeMemorial alt={photo("/keychains/circle-queenbee-memorial.jpg").alt} />
      <Faq />
      <HomeClose alt={photo("/keychains/circle-biscuit-brass-linen.jpg").alt} />
    </main>
  );
}
