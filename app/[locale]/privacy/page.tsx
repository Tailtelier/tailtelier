import type { Metadata } from "next";
import Link from "next/link";
import { SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { LegalHero, LegalBody, Prose, Updated } from "@/components/LegalSections";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Tailtelier collects, uses, and protects your personal information and the photos you share to create your handcrafted pet keepsake.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main>
      <LegalHero>
        <div className="container">
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Privacy</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>Your trust matters</Eyebrow>
            <h1>Privacy Policy</h1>
            <Updated>Last updated: June 25, 2026</Updated>
          </SectionHead>
        </div>
      </LegalHero>

      <LegalBody>
        <div className="container">
          <Prose>
            <p>
              Tailtelier (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or
              &ldquo;our&rdquo;) handcrafts custom pet keepsakes from the photos
              you share with us. We know those photos are personal, and we treat
              your information with the same care we put into every piece. This
              policy explains what we collect, why we collect it, and the
              choices you have.
            </p>

            <h2>Information we collect</h2>
            <p>
              We only collect what we need to make your keepsake and get it to
              you:
            </p>
            <ul>
              <li>
                <strong>Order details</strong> — your name, email address,
                shipping address, the products you choose, and the engraving or
                personalization options you select.
              </li>
              <li>
                <strong>Pet photos</strong> — the images you upload so our
                artisans can engrave your keepsake. We use them only to create
                and fulfill your order.
              </li>
              <li>
                <strong>Payment information</strong> — your card details are
                entered directly with our payment processor, Stripe. We never
                see or store your full card number.
              </li>
              <li>
                <strong>Communications</strong> — messages you send us about an
                order, plus the order conversation tied to your purchase.
              </li>
              <li>
                <strong>Usage data</strong> — basic technical information your
                browser sends, such as device type and pages visited, used to
                keep the site working and improve it.
              </li>
            </ul>

            <h2>How we use your information</h2>
            <p>We use the information above to:</p>
            <ul>
              <li>Create, engrave, and ship your custom keepsake.</li>
              <li>
                Process payments and prevent fraudulent or unauthorized
                transactions.
              </li>
              <li>
                Send order confirmations, shipping updates, and replies to your
                questions.
              </li>
              <li>Provide customer support and manage your order.</li>
              <li>Maintain, secure, and improve our website.</li>
            </ul>
            <p>
              We do <strong>not</strong> sell your personal information, and we
              do not use your pet photos for advertising or share them publicly
              without your permission.
            </p>

            <h2>Service providers we share with</h2>
            <p>
              We share information only with the trusted partners that help us
              run Tailtelier, and only as much as each one needs:
            </p>
            <ul>
              <li>
                <strong>Stripe</strong> — securely processes your payment.
              </li>
              <li>
                <strong>Shipping carriers</strong> — deliver your keepsake to
                the address you provide.
              </li>
              <li>
                <strong>Email provider</strong> — sends your order
                confirmations and updates on our behalf.
              </li>
              <li>
                <strong>Hosting &amp; database providers</strong> — store your
                order securely so we can fulfill and support it.
              </li>
            </ul>
            <p>
              We may also disclose information when required by law, or to
              protect the rights, property, or safety of Tailtelier and our
              customers.
            </p>

            <h2>Your photos</h2>
            <p>
              The photos you upload are used solely to design and produce your
              keepsake. We retain them while your order is active and for a
              reasonable period afterward in case you reorder or need a
              replacement. You can ask us to delete your photos at any time by
              contacting us — see below.
            </p>

            <h2>Data retention</h2>
            <p>
              We keep order information for as long as needed to fulfill your
              purchase, provide support, and meet our legal and accounting
              obligations. When information is no longer needed, we delete or
              anonymize it.
            </p>

            <h2>Security</h2>
            <p>
              We use industry-standard safeguards to protect your information,
              including encryption in transit and secure, access-controlled
              storage. No method of transmission or storage is ever completely
              secure, but we work hard to keep your data safe.
            </p>

            <h2>Your rights</h2>
            <p>
              Depending on where you live, you may have the right to access,
              correct, delete, or export your personal information, or to object
              to certain uses. To exercise any of these rights, just email us
              and we&apos;ll help.
            </p>

            <h2>Cookies</h2>
            <p>
              We use a small number of cookies and similar technologies to keep
              your cart working, remember your preferences, and understand how
              the site is used. You can control cookies through your browser
              settings, though some features may not work without them.
            </p>

            <h2>Children&apos;s privacy</h2>
            <p>
              Tailtelier is intended for adults. We do not knowingly collect
              personal information from children under 13. If you believe a
              child has provided us information, please contact us and we will
              delete it.
            </p>

            <h2>Changes to this policy</h2>
            <p>
              We may update this policy from time to time. When we do, we&apos;ll
              revise the &ldquo;last updated&rdquo; date above, and significant
              changes will be highlighted on this page.
            </p>

            <h2>Contact us</h2>
            <p>
              Questions about your privacy or this policy? Email us at{" "}
              <a href="mailto:hello@tailtelier.com">hello@tailtelier.com</a> and
              we&apos;ll get back to you.
            </p>
          </Prose>
        </div>
      </LegalBody>
    </main>
  );
}
