import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Checkout (success/cancel) pages are transient, per-order flows with no SEO
// value. Keep them out of search indexes (robots.ts also disallows /checkout).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("checkout.title"),
    robots: { index: false, follow: false },
  };
}

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
