import type { Metadata } from "next";

// Order lookup and the per-order confirmation conversation contain private
// customer data and must never be indexed (robots.ts also disallows /orders).
export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
