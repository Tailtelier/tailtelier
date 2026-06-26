import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { CartProvider } from "@/components/context/CartContext";
import { EmotionRegistry } from "@/components/context/EmotionRegistry";
import { Announce } from "@/components/ui/Announce";
import { JsonLd } from "@/components/JsonLd";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import { organizationSchema, websiteSchema } from "@/lib/structured-data";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  // Resolves relative OG/canonical URLs (and the icon image) to absolute ones
  // for crawlers and social scrapers.
  metadataBase: new URL(SITE_URL),
  // Pages that set only a `title` get the brand suffix appended automatically;
  // the home page uses `default`.
  title: {
    default: "Tailtelier — Turn Your Pet's Photo Into a Keepsake",
    template: "%s — Tailtelier",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "pet portrait jewelry",
    "custom pet keepsake",
    "engraved pet necklace",
    "pet memorial jewelry",
    "pet collar tags",
    "pet keychain",
    "dog portrait pendant",
    "cat portrait jewelry",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Tailtelier — Handcrafted Pet Keepsakes",
    description:
      "Turn your pet's photo into something forever — engraved in solid metal, made by hand.",
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [
      {
        url: OG_IMAGE,
        width: 512,
        height: 512,
        alt: "Tailtelier — handcrafted pet keepsakes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tailtelier — Handcrafted Pet Keepsakes",
    description:
      "Turn your pet's photo into something forever — engraved in solid metal, made by hand.",
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <EmotionRegistry>
          <CartProvider>
            <Announce>
              <span>
                ✦ Free engraving &amp; worldwide shipping on every keepsake ✦
              </span>
            </Announce>
            <Header />
            {children}
            <Footer />
            <Reveal />
          </CartProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
}
