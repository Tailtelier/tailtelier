import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { fontVariables } from "@/app/fonts";
import { ADMIN_NONCE_HEADER } from "@/lib/csp";
import { EmotionRegistry } from "@tailtelier/shared/ui/EmotionRegistry";
import { AdminMain } from "@/components/ui";

// Always render admin routes dynamically so pages are never statically
// prerendered or served from CDN prerender cache.
export const dynamic = "force-dynamic";

// Standalone root layout for the English-only studio admin portal. Never
// indexed or archived by search engines (reinforced by robots.ts and
// X-Robots-Tag).
export const metadata: Metadata = {
  title: "Tailtelier Studio Admin",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get(ADMIN_NONCE_HEADER) ?? undefined;

  return (
    <html lang="en" className={fontVariables}>
      <body>
        <EmotionRegistry nonce={nonce}>
          <AdminMain>{children}</AdminMain>
        </EmotionRegistry>
      </body>
    </html>
  );
}
