import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "@/app/fonts";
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <EmotionRegistry>
          <AdminMain>{children}</AdminMain>
        </EmotionRegistry>
      </body>
    </html>
  );
}
