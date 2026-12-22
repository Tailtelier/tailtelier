import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "../globals.css";
import { fontVariables } from "@/app/fonts";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { CartProvider } from "@/components/context/CartContext";
import { EmotionRegistry } from "@tailtelier/shared/ui/EmotionRegistry";
import { Announce } from "@/components/ui/Announce";
import { PreviewNotice } from "@/components/PreviewNotice";
import { JsonLd } from "@/components/JsonLd";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import { organizationSchema, websiteSchema } from "@/lib/structured-data";
import { routing, type Locale } from "@/i18n/routing";
import {
  alternatesFor,
  ogAlternateLocales,
  ogLocale,
} from "@/lib/i18n/alternates";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const active: Locale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: active, namespace: "metadata" });

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("home.title"),
      template: "%s — Tailtelier",
    },
    description: t("home.description"),
    applicationName: SITE_NAME,
    keywords: [
      "pet portrait jewelry",
      "custom pet keepsake",
      "engraved pet necklace",
      "pet memorial jewelry",
      "pet collar tags",
      "pet keychain",
      "dog portrait pendant",
      "cat portrait jewelry",
    ],
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    alternates: alternatesFor("/"),
    openGraph: {
      title: t("home.ogTitle"),
      description: t("home.ogDescription"),
      url: alternatesFor("/").languages[active],
      siteName: SITE_NAME,
      type: "website",
      locale: ogLocale(active),
      alternateLocale: ogAlternateLocales(active),
      images: [
        {
          url: OG_IMAGE,
          width: 512,
          height: 512,
          alt: "Tailtelier — handcrafted pet keepsakes",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t("home.ogTitle"),
      description: t("home.ogDescription"),
      images: [OG_IMAGE],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  // Enables static rendering for this locale's pages.
  setRequestLocale(locale);

  const t = await getTranslations("announce");

  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <EmotionRegistry>
          <NextIntlClientProvider>
            <CartProvider>
              <Announce>
                <span>{t("banner")}</span>
              </Announce>
              <Header />
              {children}
              <Footer />
              <Reveal />
              <PreviewNotice />
            </CartProvider>
          </NextIntlClientProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
}
