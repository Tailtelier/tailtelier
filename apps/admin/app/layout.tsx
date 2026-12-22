import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "@/app/fonts";
import { EmotionRegistry } from "@tailtelier/shared/ui/EmotionRegistry";
import { AdminMain } from "@/components/ui";

// Standalone root layout for the English-only studio admin portal. Never
// indexed by search engines (reinforced by robots.ts and X-Robots-Tag).
export const metadata: Metadata = {
  title: "Tailtelier Studio Admin",
  robots: { index: false, follow: false },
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
