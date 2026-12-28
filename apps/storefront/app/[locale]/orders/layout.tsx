import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Order lookup and the per-order confirmation conversation contain private
// customer data and must never be indexed (robots.ts also disallows /orders).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    title: t("orders.title"),
    robots: { index: false, follow: false },
  };
}

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
