import Stripe from "stripe";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ActionRow } from "@/components/ui/ActionRow";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CartEmpty } from "@/components/ui/Cart";
import { ClearCart } from "@/components/ClearCart";
import { openOrderFromCheckout } from "@/app/[locale]/orders/actions";
import { getOrderBySessionId } from "@/lib/db/orders";
import { env } from "@/lib/env";
import { Stepper } from "@/components/Stepper";
import { Section } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SuccessDetail } from "@/components/ui/SuccessDetail";
import { SuccessLead } from "@/components/ui/SuccessLead";

export const dynamic = "force-dynamic";

// Stages shown in the confirmation stepper; labels live under checkout.steps.
const ORDER_STEPS = ["paid", "design", "designConfirmed", "production", "shipping", "delivered"] as const;

async function getSession(sessionId: string | undefined) {
  const secret = env.STRIPE_SECRET_KEY;
  if (!sessionId || !secret) return null;
  try {
    const stripe = new Stripe(secret);
    return await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }
}

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  const { session_id } = await searchParams;
  const session = await getSession(session_id);
  const email = session?.customer_details?.email;
  const total =
    session?.amount_total != null
      ? `$${(session.amount_total / 100).toFixed(2)}`
      : null;

  // Offer the order link if the webhook has already recorded the order. If not
  // (a brief race after payment), we omit it. The link goes through
  // a server action (openOrderFromCheckout), which trusts the Stripe session id in this URL as proof of
  // purchase and lands the customer on the order page without the email gate.
  let hasOrder = false;
  if (session_id && env.DATABASE_URL) {
    try {
      hasOrder = !!(await getOrderBySessionId(session_id));
    } catch {
      hasOrder = false;
    }
  }

  return (
    <main>
      <ClearCart />
      <Section>
        <CartEmpty className="container">
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1>{t("title")}</h1>
          <SuccessLead>
            {t.rich("body", {
              line: (chunks) => <span>{chunks}</span>,
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </SuccessLead>
          <Stepper
            steps={ORDER_STEPS.map((key) => ({ key, label: t(`steps.${key}`) }))}
            current="design"
            ariaLabel={t("stepperLabel")}
            stateLabels={{
              completed: t("stepState.completed"),
              current: t("stepState.current"),
              upcoming: t("stepState.upcoming"),
            }}
          />
          {total && (
            <SuccessDetail>
              {t("totalCharged")} <strong>{total}</strong>
              {email ? t("receiptSuffix", { email }) : ""}
            </SuccessDetail>
          )}
          <ActionRow>
            {hasOrder && (
              <form action={openOrderFromCheckout}>
                <input type="hidden" name="session_id" value={session_id} />
                <input type="hidden" name="locale" value={locale} />
                <Button type="submit" variant="primary">
                  {t("viewOrder")}
                </Button>
              </form>
            )}
            <ButtonLink
              href="/shop"
              variant={hasOrder ? "ghost" : "primary"}
            >
              {t("backToShop")}
            </ButtonLink>
          </ActionRow>
        </CartEmpty>
      </Section>
    </main>
  );
}
