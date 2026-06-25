import Stripe from "stripe";
import { ActionRow } from "@/components/ui/ActionRow";
import { ButtonLink } from "@/components/ui/Button";
import { CartEmpty } from "@/components/ui/Cart";
import { ClearCart } from "@/components/ClearCart";
import { getOrderBySessionId } from "@/lib/db/orders";
import { env } from "@/lib/env";
import { Section } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SuccessDetail } from "@/components/ui/SuccessDetail";

export const dynamic = "force-dynamic";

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
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const session = await getSession(session_id);
  const email = session?.customer_details?.email;
  const total =
    session?.amount_total != null
      ? `$${(session.amount_total / 100).toFixed(2)}`
      : null;

  // Link to the order page if the webhook has already recorded the order. If
  // not (a brief race after payment), we simply omit the link.
  let orderId: string | null = null;
  if (session_id && env.DATABASE_URL) {
    try {
      const order = await getOrderBySessionId(session_id);
      orderId = order?.id ?? null;
    } catch {
      orderId = null;
    }
  }

  return (
    <main>
      <ClearCart />
      <Section>
        <CartEmpty className="container">
          <Eyebrow>Order confirmed</Eyebrow>
          <h1>Thank you ✦</h1>
          <p>
            Your keepsakes are on their way to our studio. We&apos;ll email you a
            proof of each engraving before we begin handcrafting.
          </p>
          {total && (
            <SuccessDetail>
              Total charged: <strong>{total}</strong>
              {email ? ` · Receipt sent to ${email}` : ""}
            </SuccessDetail>
          )}
          <ActionRow>
            {orderId && (
              <ButtonLink href={`/orders/${orderId}`} variant="primary">
                View your order
              </ButtonLink>
            )}
            <ButtonLink
              href="/shop"
              variant={orderId ? "ghost" : "primary"}
            >
              Back to the shop
            </ButtonLink>
          </ActionRow>
        </CartEmpty>
      </Section>
    </main>
  );
}
