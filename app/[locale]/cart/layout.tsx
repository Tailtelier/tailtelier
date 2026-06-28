import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// The cart is a private, per-visitor flow with no SEO value. Keep it out of
// search indexes (robots.ts also disallows /cart).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("cart.title"),
    robots: { index: false, follow: false },
  };
}

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
