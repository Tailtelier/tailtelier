import Link from "next/link";
import Stripe from "stripe";
import { ClearCart } from "@/components/ClearCart";

export const dynamic = "force-dynamic";

async function getSession(sessionId: string | undefined) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!sessionId || !secret || secret.startsWith("sk_test_REPLACE")) return null;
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

  return (
    <main>
      <ClearCart />
      <section className="section">
        <div className="container cart-empty">
          <p className="eyebrow">Order confirmed</p>
          <h1>Thank you ✦</h1>
          <p>
            Your keepsakes are on their way to our studio. We&apos;ll email you a
            proof of each engraving before we begin handcrafting.
          </p>
          {total && (
            <p className="success-detail">
              Total charged: <strong>{total}</strong>
              {email ? ` · Receipt sent to ${email}` : ""}
            </p>
          )}
          <Link href="/shop" className="btn btn-primary">
            Back to the shop
          </Link>
        </div>
      </section>
    </main>
  );
}
