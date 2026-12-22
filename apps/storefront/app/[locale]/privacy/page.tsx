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
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    title: t("privacy.title"),
    description: t("privacy.description"),
    alternates: alternatesFor("/privacy"),
  };
}

export default async function PrivacyPage({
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
  };

  return (
    <main>
      <LegalHero>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">{t("common.home")}</Link>
            <span>/</span>
            <span>{t("legal.privacy.breadcrumbCurrent")}</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>{t("legal.privacy.eyebrow")}</Eyebrow>
            <h1>{t("legal.privacy.title")}</h1>
            <Updated>{t("legal.privacy.lastUpdated")}</Updated>
          </SectionHead>
        </div>
      </LegalHero>

      <LegalBody>
        <div className="container">
          <Prose>
            <p>{t("legal.privacy.intro")}</p>

            <h2>{t("legal.privacy.sections.collect.heading")}</h2>
            <p>{t("legal.privacy.sections.collect.intro")}</p>
            <ul>
              {(t.raw("legal.privacy.sections.collect.items") as string[]).map(
                (_, i) => (
                  <li key={i}>
                    {t.rich(`legal.privacy.sections.collect.items.${i}`, richTags)}
                  </li>
                )
              )}
            </ul>

            <h2>{t("legal.privacy.sections.use.heading")}</h2>
            <p>{t("legal.privacy.sections.use.intro")}</p>
            <ul>
              {(t.raw("legal.privacy.sections.use.items") as string[]).map(
                (item, i) => (
                  <li key={i}>{item}</li>
                )
              )}
            </ul>
            <p>{t.rich("legal.privacy.sections.use.outro", richTags)}</p>

            <h2>{t("legal.privacy.sections.share.heading")}</h2>
            <p>{t("legal.privacy.sections.share.intro")}</p>
            <ul>
              {(t.raw("legal.privacy.sections.share.items") as string[]).map(
                (_, i) => (
                  <li key={i}>
                    {t.rich(`legal.privacy.sections.share.items.${i}`, richTags)}
                  </li>
                )
              )}
            </ul>
            <p>{t("legal.privacy.sections.share.outro")}</p>

            <h2>{t("legal.privacy.sections.photos.heading")}</h2>
            <p>{t("legal.privacy.sections.photos.body")}</p>

            <h2>{t("legal.privacy.sections.retention.heading")}</h2>
            <p>{t("legal.privacy.sections.retention.body")}</p>

            <h2>{t("legal.privacy.sections.security.heading")}</h2>
            <p>{t("legal.privacy.sections.security.body")}</p>

            <h2>{t("legal.privacy.sections.rights.heading")}</h2>
            <p>{t("legal.privacy.sections.rights.body")}</p>

            <h2>{t("legal.privacy.sections.cookies.heading")}</h2>
            <p>{t("legal.privacy.sections.cookies.body")}</p>

            <h2>{t("legal.privacy.sections.children.heading")}</h2>
            <p>{t("legal.privacy.sections.children.body")}</p>

            <h2>{t("legal.privacy.sections.changes.heading")}</h2>
            <p>{t("legal.privacy.sections.changes.body")}</p>

            <h2>{t("legal.privacy.sections.contact.heading")}</h2>
            <p>{t.rich("legal.privacy.sections.contact.body", richTags)}</p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
