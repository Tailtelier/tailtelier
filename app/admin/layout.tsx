import type { Metadata } from "next";
import { AdminMain } from "@/components/admin/ui";

// Keep the admin portal out of search engines. Access is already gated by
// middleware; this is belt-and-braces for any leaked link.
export const metadata: Metadata = {
  title: "Studio admin — Tailtelier",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminMain>{children}</AdminMain>;
}
