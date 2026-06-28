import type { Metadata } from "next";
import Link from "next/link";
import { SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { LegalHero, LegalBody, Prose, Updated } from "@/components/LegalSections";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that apply to orders placed through Tailtelier, including ordering, custom-made products, cancellations, returns, and shipping.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main>
      <LegalHero>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Terms</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>The fine print</Eyebrow>
            <h1>Terms of Service</h1>
            <Updated>Last updated: June 25, 2026</Updated>
          </SectionHead>
        </div>
      </LegalHero>

      <LegalBody>
        <div className="container">
          <Prose>
            <p>
              These terms apply to every purchase made through tailtelier.com
              (the &ldquo;site&rdquo;). By placing an order, you agree to the
              terms below. Please read them carefully — because our keepsakes
              are made to order from your photos, the rules around cancellations
              and returns are a little different from off-the-shelf goods.
            </p>

            <h2>About us</h2>
            <p>
              Tailtelier handcrafts custom pet-portrait jewelry and keepsakes,
              engraved in solid metal from the photo you provide. We&apos;re
              based in Los Angeles and ship worldwide.
            </p>

            <h2>Placing an order</h2>
            <p>
              Product listings on the site are an invitation to order, not a
              binding offer. When you complete checkout, you submit a binding
              order for the items in your cart. Your contract with us is formed
              once we send an order confirmation by email. We reserve the right
              to decline or cancel an order — for example, if an item is
              unavailable or a photo cannot be used (see below) — in which case
              any payment is refunded in full.
            </p>

            <h2>Prices and payment</h2>
            <ul>
              <li>
                Prices are shown in US dollars. Any applicable taxes and
                shipping are displayed at checkout before you pay.
              </li>
              <li>
                Payments are processed securely by Stripe. We accept the major
                cards and wallets Stripe supports, including Visa, Mastercard,
                American Express, Apple Pay, and Google Pay.
              </li>
              <li>
                We never see or store your full card details — they go directly
                to our payment processor.
              </li>
            </ul>

            <h2>Custom-made products</h2>
            <p>
              Every Tailtelier keepsake is personalized and made to order from
              the photo and engraving details you provide. Because each piece is
              produced uniquely for you, it cannot be resold, and the
              cancellation and return rules below reflect that.
            </p>

            <h2>Cancellations</h2>
            <p>
              You can cancel your order within <strong>24 hours</strong> of
              placing it by emailing{" "}
              <a href="mailto:hello@tailtelier.com">hello@tailtelier.com</a> with
              your order number. After 24 hours, production of your custom piece
              begins and the order can no longer be cancelled.
            </p>

            <h2>Returns and refunds</h2>
            <p>
              Because our keepsakes are custom-made, they are exempt from
              standard change-of-mind returns. That said, we stand behind our
              craft:
            </p>
            <ul>
              <li>
                If your keepsake arrives <strong>damaged or defective</strong>,
                contact us within 14 days of delivery with photos and we&apos;ll
                replace it or refund you.
              </li>
              <li>
                If we made an error — the wrong item, metal, or engraving from
                what you ordered — we&apos;ll put it right at no cost to you.
              </li>
              <li>
                We can&apos;t accept returns for change of mind, or for issues
                caused by an unclear or low-quality photo that was approved at
                checkout.
              </li>
            </ul>

            <h2 id="shipping">Shipping and delivery</h2>
            <p>
              Production typically takes 5&ndash;7 business days, after which
              your keepsake ships. Delivery times vary by destination and the
              shipping method chosen at checkout. Title and risk of loss pass to
              you once the order is handed to the carrier.
            </p>

            <h2>Your photos</h2>
            <p>
              By uploading a photo, you confirm that you own it or have the right
              to use it, and that it contains nothing unlawful, offensive, or
              unsuitable for engraving. We may decline to produce an order if a
              photo is unsuitable, and we use your photos only to create your
              keepsake (see our{" "}
              <Link href="/privacy">Privacy Policy</Link>).
            </p>

            <h2>Intellectual property</h2>
            <p>
              All content on this site — including text, images, logos, and
              designs — belongs to Tailtelier and may not be reproduced without
              our written permission. You keep all rights to the photos you
              upload.
            </p>

            <h2>Limitation of liability</h2>
            <p>
              To the fullest extent permitted by law, our total liability for any
              order is limited to the amount you paid for it. We are not liable
              for indirect or consequential losses arising from your use of the
              site or our products.
            </p>

            <h2>Governing law</h2>
            <p>
              These terms are governed by the laws of the State of California,
              USA, and any disputes will be subject to the courts located there.
            </p>

            <h2>Contact us</h2>
            <p>
              Questions about these terms or your order? Email us at{" "}
              <a href="mailto:hello@tailtelier.com">hello@tailtelier.com</a>.
            </p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
