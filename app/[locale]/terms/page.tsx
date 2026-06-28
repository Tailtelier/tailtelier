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
  const t = await getTranslations();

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
            <Link href="/">{t("Common.home")}</Link>
            <span>/</span>
            <span>{t("Legal.terms.breadcrumbCurrent")}</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>{t("Legal.terms.eyebrow")}</Eyebrow>
            <h1>{t("Legal.terms.title")}</h1>
            <Updated>{t("Legal.terms.lastUpdated")}</Updated>
          </SectionHead>
        </div>
      </LegalHero>

      <LegalBody>
        <div className="container">
          <Prose>
            <p>{t("Legal.terms.intro")}</p>

            <h2>{t("Legal.terms.sections.about.heading")}</h2>
            <p>{t("Legal.terms.sections.about.body")}</p>

            <h2>{t("Legal.terms.sections.placing.heading")}</h2>
            <p>{t("Legal.terms.sections.placing.body")}</p>

            <h2>{t("Legal.terms.sections.prices.heading")}</h2>
            <ul>
              {(t.raw("Legal.terms.sections.prices.items") as string[]).map(
                (item, i) => (
                  <li key={i}>{item}</li>
                )
              )}
            </ul>

            <h2>{t("Legal.terms.sections.custom.heading")}</h2>
            <p>{t("Legal.terms.sections.custom.body")}</p>

            <h2>{t("Legal.terms.sections.cancellations.heading")}</h2>
            <p>{t.rich("Legal.terms.sections.cancellations.body", richTags)}</p>

            <h2>{t("Legal.terms.sections.returns.heading")}</h2>
            <p>{t("Legal.terms.sections.returns.intro")}</p>
            <ul>
              {(t.raw("Legal.terms.sections.returns.items") as string[]).map(
                (_, i) => (
                  <li key={i}>
                    {t.rich(`Legal.terms.sections.returns.items.${i}`, richTags)}
                  </li>
                )
              )}
            </ul>

            <h2 id="shipping">{t("Legal.terms.sections.shipping.heading")}</h2>
            <p>{t("Legal.terms.sections.shipping.body")}</p>

            <h2>{t("Legal.terms.sections.photos.heading")}</h2>
            <p>{t.rich("Legal.terms.sections.photos.body", richTags)}</p>

            <h2>{t("Legal.terms.sections.ip.heading")}</h2>
            <p>{t("Legal.terms.sections.ip.body")}</p>

            <h2>{t("Legal.terms.sections.liability.heading")}</h2>
            <p>{t("Legal.terms.sections.liability.body")}</p>

            <h2>{t("Legal.terms.sections.law.heading")}</h2>
            <p>{t("Legal.terms.sections.law.body")}</p>

            <h2>{t("Legal.terms.sections.contact.heading")}</h2>
            <p>{t.rich("Legal.terms.sections.contact.body", richTags)}</p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
