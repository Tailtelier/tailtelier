import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getWebhookSecret } from "@/lib/stripe-webhook";

// Stripe signature verification needs the raw, unparsed request body, so this
// route must run on the Node.js runtime and read the body as text.
export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || secret.startsWith("sk_test_REPLACE")) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 500 }
    );
  }

  const signingSecret = getWebhookSecret();
  if (!signingSecret) {
    return NextResponse.json(
      { error: "Webhook signing secret is not configured." },
      { status: 500 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const stripe = new Stripe(secret);
  const payload = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, signingSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook verification failed: ${message}` },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      // TODO: fulfill the order — mark paid, send confirmation, etc.
      console.info(
        `[stripe-webhook] checkout.session.completed: ${session.id}`
      );
      break;
    }
    default:
      // Unhandled event types are acknowledged so Stripe stops retrying.
      console.info(`[stripe-webhook] Unhandled event: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
