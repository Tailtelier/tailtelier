import type Stripe from "stripe";
import { env } from "@/lib/env";

// Single source of truth for the webhook endpoint, shared by the receiver
// route (app/api/webhooks/stripe/route.ts) and the startup auto-config
// (instrumentation.ts).

export const WEBHOOK_PATH = "/api/webhooks/stripe";

// Events we subscribe to when auto-registering. Keep in sync with what the
// receiver route actually handles.
export const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] =
  ["checkout.session.completed"];

// When the webhook endpoint is created via the Stripe API at startup, Stripe
// returns the signing secret exactly once. We stash it here so the receiver
// route running in the same server process can verify events even if
// STRIPE_WEBHOOK_SECRET wasn't set in the environment. This is a best-effort
// fallback for a single long-lived server; on serverless / multi-instance
// deploys, set STRIPE_WEBHOOK_SECRET explicitly instead.
let runtimeWebhookSecret: string | null = null;

export function setRuntimeWebhookSecret(secret: string): void {
  runtimeWebhookSecret = secret;
}

export function getWebhookSecret(): string | null {
  return env.STRIPE_WEBHOOK_SECRET || runtimeWebhookSecret;
}

// Public base URL Stripe must be able to reach. Stripe cannot deliver to
// localhost, so auto-registration only runs when this is a public https URL.
// `env` guarantees a syntactically valid URL when set, so we only need the
// feature-specific https/non-local checks here.
export function getPublicBaseUrl(): string | null {
  const url = env.NEXT_PUBLIC_SITE_URL;
  if (!url) return null;
  const { hostname, protocol } = new URL(url);
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".local");
  if (isLocal || protocol !== "https:") return null;
  return url.replace(/\/$/, "");
}

/**
 * Idempotently ensure a Stripe webhook endpoint exists for this deployment.
 *
 * - Lists existing endpoints and matches on the exact URL — safe to call on
 *   every boot and restart without creating duplicates.
 * - Creates the endpoint (subscribed to WEBHOOK_EVENTS) only when missing.
 * - Captures the signing secret returned at creation so the receiver route
 *   can verify events in this process.
 */
export async function ensureWebhookEndpoint(stripe: Stripe): Promise<void> {
  if (env.STRIPE_WEBHOOK_SECRET) {
    return;
  }

  const baseUrl = getPublicBaseUrl();
  if (!baseUrl) {
    console.info(
      `[stripe-webhook] No public NEXT_PUBLIC_SITE_URL set — skipping ` +
        `auto-registration. For local dev run:\n` +
        `  stripe listen --forward-to localhost:4321${WEBHOOK_PATH}`
    );
    return;
  }

  const webhookUrl = `${baseUrl}${WEBHOOK_PATH}`;

  // Find an existing endpoint pointing at our URL (paginate defensively).
  for await (const endpoint of stripe.webhookEndpoints.list({ limit: 100 })) {
    if (endpoint.url === webhookUrl) {
      console.info(
        `[stripe-webhook] Endpoint already configured: ${endpoint.id}`
      );
      return;
    }
  }

  const created = await stripe.webhookEndpoints.create({
    url: webhookUrl,
    enabled_events: WEBHOOK_EVENTS,
    description: "Auto-configured by tailtelier on startup",
  });

  if (created.secret) {
    setRuntimeWebhookSecret(created.secret);
  }

  console.info(
    `[stripe-webhook] Created endpoint ${created.id} → ${webhookUrl}\n` +
      `[stripe-webhook] Signing secret captured for this process. To make it ` +
      `durable across restarts/instances, set:\n` +
      `  STRIPE_WEBHOOK_SECRET=${created.secret ?? "<whsec_...>"}`
  );
}
