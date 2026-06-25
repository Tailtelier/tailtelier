import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { CartProvider } from "@/components/context/CartContext";
import { EmotionRegistry } from "@/components/context/EmotionRegistry";
import { Announce } from "@/components/ui/Announce";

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
  title: "Tailtelier — Turn Your Pet's Photo Into a Keepsake",
  description:
    "Tailtelier transforms your pet's photo into handcrafted memorial jewelry and keepsakes engraved in solid metal. Carry them with you, every day.",
  openGraph: {
    title: "Tailtelier — Handcrafted Pet Keepsakes",
    description:
      "Turn your pet's photo into something forever — engraved in solid metal, made by hand.",
    type: "website",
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
