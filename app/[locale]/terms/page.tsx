import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { LegalHero, LegalBody, Prose, Updated } from "@/components/LegalSections";
import { alternatesFor } from "@/lib/i18n/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("terms.title"),
    description: t("terms.description"),
    alternates: alternatesFor("/terms"),
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Legal.terms");
  const tCommon = await getTranslations("Common");

  const richTags = {
    strong: (chunks: React.ReactNode) => <strong>{chunks}</strong>,
    email: () => <a href="mailto:hello@tailtelier.com">hello@tailtelier.com</a>,
    privacy: (chunks: React.ReactNode) => (
      <Link href="/privacy">{chunks}</Link>
    ),
  };

  return (
    <main>
      <LegalHero>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">{tCommon("home")}</Link>
            <span>/</span>
            <span>{t("breadcrumbCurrent")}</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <h1>{t("title")}</h1>
            <Updated>{t("lastUpdated")}</Updated>
          </SectionHead>
        </div>
      </LegalHero>

      <LegalBody>
        <div className="container">
          <Prose>
            <p>{t("intro")}</p>

            <h2>{t("sections.about.heading")}</h2>
            <p>{t("sections.about.body")}</p>

            <h2>{t("sections.placing.heading")}</h2>
            <p>{t("sections.placing.body")}</p>

            <h2>{t("sections.prices.heading")}</h2>
            <ul>
              {(t.raw("sections.prices.items") as string[]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>

            <h2>{t("sections.custom.heading")}</h2>
            <p>{t("sections.custom.body")}</p>

            <h2>{t("sections.cancellations.heading")}</h2>
            <p>{t.rich("sections.cancellations.body", richTags)}</p>

            <h2>{t("sections.returns.heading")}</h2>
            <p>{t("sections.returns.intro")}</p>
            <ul>
              {(t.raw("sections.returns.items") as string[]).map((_, i) => (
                <li key={i}>
                  {t.rich(`sections.returns.items.${i}`, richTags)}
                </li>
              ))}
            </ul>

            <h2 id="shipping">{t("sections.shipping.heading")}</h2>
            <p>{t("sections.shipping.body")}</p>

            <h2>{t("sections.photos.heading")}</h2>
            <p>{t.rich("sections.photos.body", richTags)}</p>

            <h2>{t("sections.ip.heading")}</h2>
            <p>{t("sections.ip.body")}</p>

            <h2>{t("sections.liability.heading")}</h2>
            <p>{t("sections.liability.body")}</p>

            <h2>{t("sections.law.heading")}</h2>
            <p>{t("sections.law.body")}</p>

            <h2>{t("sections.contact.heading")}</h2>
            <p>{t.rich("sections.contact.body", richTags)}</p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
