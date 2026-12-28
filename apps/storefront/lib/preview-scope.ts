import type Stripe from "stripe";
import { env } from "@/lib/env";

// All Previews share one Stripe sandbox, and Stripe delivers each event to every
// endpoint in it. Checkout therefore stamps the session with the Preview that
// created it, and the webhook only handles sessions carrying its own stamp.
//
// The stamp is the stable Git branch host, so every deployment of a branch
// shares it. Production and local dev neither stamp sessions nor accept stamped
// ones.
export const PREVIEW_SCOPE_METADATA_KEY = "preview_deployment";

// PREVIEW_DATABASE_ENDPOINT_ID only exists on managed Previews, so it still
// identifies one if Vercel's system variables aren't exposed to the runtime.
const isPreview = () =>
  env.VERCEL_ENV === "preview" || Boolean(env.PREVIEW_DATABASE_ENDPOINT_ID);

export function getPreviewScope(): string | null {
  return (isPreview() && env.VERCEL_BRANCH_URL) || null;
}

export function sessionBelongsHere(
  session: Pick<Stripe.Checkout.Session, "metadata">
): boolean {
  const owner = session.metadata?.[PREVIEW_SCOPE_METADATA_KEY] ?? null;
  // A Preview that can't identify itself accepts nothing.
  if (isPreview()) return owner !== null && owner === getPreviewScope();
  return owner === null;
}
