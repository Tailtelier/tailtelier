import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getWebhookSecret } from "@/lib/stripe-webhook";
import { recordOrderFromSession } from "@tailtelier/shared/db/orders";
import { checkPreviewDatabase } from "@tailtelier/shared/db/preview-guard";
import { env } from "@/lib/env";
import { sessionBelongsHere } from "@/lib/preview-scope";

// Pin this route to the Node.js runtime.
//
// Node is already the default for App Router route handlers, so this line is
// redundant in isolation — but it is a deliberate, defensive pin rather than
// noise: `stripe.webhooks.constructEvent` (below) verifies signatures using
// synchronous Node `crypto`, which is not available on the Edge runtime. If
// the project default is ever flipped to Edge (e.g. a parent segment sets
// `export const runtime = "edge"`, or a future Next.js config change), this
// keeps the webhook on Node so signature verification keeps working. We also
// read the raw request body via `req.text()` for the same verification, which
// relies on the Node runtime's request handling.
export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = env.STRIPE_SECRET_KEY;
  if (!secret) {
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
      console.info(
        `[stripe-webhook] checkout.session.completed: ${session.id}`
      );
      // Stripe fans every event out to every endpoint in the account, each
      // validly signed with that endpoint's own secret — so a good signature
      // does not mean the checkout started here. Acknowledge and drop the rest.
      if (!sessionBelongsHere(session)) {
        console.info(
          `[stripe-webhook] ${session.id} belongs to another deployment — ignoring.`
        );
        break;
      }
      // Fail (so Stripe retries) rather than write to a database that isn't
      // verified as this Preview's Neon branch. Always "ok" outside Previews.
      const database = checkPreviewDatabase(env);
      if (database !== "ok") {
        console.error(`[stripe-webhook] Preview database ${database}.`);
        return NextResponse.json(
          { error: "Preview database is not verified." },
          { status: 503 }
        );
      }
      try {
        await recordOrderFromSession(stripe, session.id);
      } catch (err) {
        // Don't fail the webhook on persistence errors — returning non-2xx
        // would make Stripe retry. Log so the order can be reconciled.
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[orders] Failed to record order: ${message}`);
      }
      break;
    }
    default:
      // Unhandled event types are acknowledged so Stripe stops retrying.
      console.info(`[stripe-webhook] Unhandled event: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
