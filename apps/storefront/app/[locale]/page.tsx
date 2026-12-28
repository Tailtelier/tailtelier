import { Hero } from "@/components/Hero";
import { ValueStrip } from "@/components/ValueStrip";
import { Shop } from "@/components/Shop";
import { Feature } from "@/components/Feature";
import { Process } from "@/components/Process";
import { Reviews } from "@/components/Reviews";
import { About } from "@/components/About";
import { Faq } from "@/components/Faq";
import { CtaBand } from "@/components/CtaBand";
import { JsonLd } from "@/components/JsonLd";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { faqSchema } from "@/lib/structured-data";
import { FAQS } from "@/lib/faq";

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
  return (
    <main>
      <JsonLd data={faqSchema(faqItems)} />
      <Hero />
      <ValueStrip />
      <Shop />
      <Feature />
      <Process />
      <Reviews />
      <About />
      <Faq />
      <CtaBand />
    </main>
  );
}
