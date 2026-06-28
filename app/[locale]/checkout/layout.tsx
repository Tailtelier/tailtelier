import type { Metadata } from "next";

// Checkout (success/cancel) pages are transient, per-order flows with no SEO
// value. Keep them out of search indexes (robots.ts also disallows /checkout).
export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
