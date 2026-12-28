// Next.js runs register() once when the server process boots, before any
// requests are handled — the right place to idempotently auto-configure the
// Stripe webhook endpoint.
//
// Docs: https://nextjs.org/docs/app/guides/instrumentation

export async function register() {
  // Guard against running on the Edge runtime, where the Stripe SDK and the
  // network call are unavailable/undesirable.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { env } = await import("@/lib/env");
  // Preview endpoints and their signing secrets are managed per Git branch by
  // scripts/preview-webhooks.mjs. Registering here too would create duplicates.
  if (env.VERCEL_ENV === "preview") return;

  const secret = env.STRIPE_SECRET_KEY;
  if (!secret) {
    console.info(
      "[stripe-webhook] STRIPE_SECRET_KEY not configured — skipping webhook auto-config."
    );
    return;
  }

  if (env.STRIPE_WEBHOOK_SECRET) {
    return;
  }

  if (secret.startsWith("rk_")) {
    console.info(
      "[stripe-webhook] Restricted Stripe key (rk_*) configured — skipping webhook auto-config; configure the webhook endpoint and STRIPE_WEBHOOK_SECRET in Stripe Dashboard."
    );
    return;
  }

  try {
    const Stripe = (await import("stripe")).default;
    const { ensureWebhookEndpoint } = await import("@/lib/stripe-webhook");
    await ensureWebhookEndpoint(new Stripe(secret));
  } catch (err) {
    // Never let webhook setup crash server startup.
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[stripe-webhook] Auto-config failed: ${message}`);
  }
}
