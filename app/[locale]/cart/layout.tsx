import type { Metadata } from "next";

// The cart is a private, per-visitor flow with no SEO value. Keep it out of
// search indexes (robots.ts also disallows /cart).
export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
