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
import { faqSchema } from "@/lib/structured-data";

export default function Home() {
  return (
    <main>
      <JsonLd data={faqSchema()} />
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
