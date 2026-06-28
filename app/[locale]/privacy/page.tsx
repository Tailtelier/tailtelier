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
  const t = await getTranslations("Legal.privacy");
  const tCommon = await getTranslations("Common");

  const richTags = {
    strong: (chunks: React.ReactNode) => <strong>{chunks}</strong>,
    email: () => <a href="mailto:hello@tailtelier.com">hello@tailtelier.com</a>,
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

            <h2>{t("sections.collect.heading")}</h2>
            <p>{t("sections.collect.intro")}</p>
            <ul>
              {(t.raw("sections.collect.items") as string[]).map((_, i) => (
                <li key={i}>
                  {t.rich(`sections.collect.items.${i}`, richTags)}
                </li>
              ))}
            </ul>

            <h2>{t("sections.use.heading")}</h2>
            <p>{t("sections.use.intro")}</p>
            <ul>
              {(t.raw("sections.use.items") as string[]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <p>{t.rich("sections.use.outro", richTags)}</p>

            <h2>{t("sections.share.heading")}</h2>
            <p>{t("sections.share.intro")}</p>
            <ul>
              {(t.raw("sections.share.items") as string[]).map((_, i) => (
                <li key={i}>
                  {t.rich(`sections.share.items.${i}`, richTags)}
                </li>
              ))}
            </ul>
            <p>{t("sections.share.outro")}</p>

            <h2>{t("sections.photos.heading")}</h2>
            <p>{t("sections.photos.body")}</p>

            <h2>{t("sections.retention.heading")}</h2>
            <p>{t("sections.retention.body")}</p>

            <h2>{t("sections.security.heading")}</h2>
            <p>{t("sections.security.body")}</p>

            <h2>{t("sections.rights.heading")}</h2>
            <p>{t("sections.rights.body")}</p>

            <h2>{t("sections.cookies.heading")}</h2>
            <p>{t("sections.cookies.body")}</p>

            <h2>{t("sections.children.heading")}</h2>
            <p>{t("sections.children.body")}</p>

            <h2>{t("sections.changes.heading")}</h2>
            <p>{t("sections.changes.body")}</p>

            <h2>{t("sections.contact.heading")}</h2>
            <p>{t.rich("sections.contact.body", richTags)}</p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
