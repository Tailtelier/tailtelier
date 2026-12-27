"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import {
  getOrderByPublicRef,
  getOrderBySessionId,
} from "@tailtelier/shared/db/orders";
import { env } from "@/lib/env";
import {
  ORDER_COOKIE,
  createOrderAccess,
  orderAccessCookieOptions,
  orderAccessSecret,
} from "@/lib/orders/access";

// Server Action backing the order lookup form (the /orders index) and the email
// gate on the order page. Auth lives here — not tRPC — because it deals in HTTP
// primitives tRPC hides: setting an httpOnly cookie and redirecting. A Server
// Action also keeps the form working without client JavaScript.
//
// Access requires BOTH the order reference and the email the order was placed
// with. On a match we set a signed cookie scoped to that order and redirect to
// it; the order page trusts the cookie thereafter (see lib/orders/access.ts).

// The form's result, surfaced to the user via useActionState. A single generic
// failure is used for "no such order" and "email doesn't match" alike, so the
// form never reveals whether a given order reference exists.
export type OrderLookupState = { error: "missing" | "mismatch" } | null;

function isLocale(value: string): value is Locale {
  return (routing.locales as readonly string[]).includes(value);
}

async function setOrderAccessCookie(
  orderId: string,
  secret: string
): Promise<void> {
  const token = await createOrderAccess(orderId, secret, Date.now());
  const forwardedProto =
    env.NODE_ENV === "production"
      ? null
      : (await headers()).get("x-forwarded-proto");
  (await cookies()).set(
    ORDER_COOKIE,
    token,
    orderAccessCookieOptions(forwardedProto)
  );
}

export async function requestOrderAccess(
  _prev: OrderLookupState,
  formData: FormData
): Promise<OrderLookupState> {
  const localeRaw = String(formData.get("locale") ?? "");
  const locale = isLocale(localeRaw) ? localeRaw : routing.defaultLocale;
  const ref = String(formData.get("ref") ?? "");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!ref.trim() || !email) return { error: "missing" };

  const secret = orderAccessSecret();
  // Fail closed when ORDER_ACCESS_SECRET is unset.
  if (!secret) {
    if (env.DATABASE_URL) {
      console.error(
        "[orders] ORDER_ACCESS_SECRET is not configured — denying order access."
      );
    }
    return { error: "mismatch" };
  }

  const order = await getOrderByPublicRef(ref);
  // Treat "not found" and "email mismatch" identically so the reference space
  // can't be probed for which orders exist.
  if (!order || (order.email ?? "").trim().toLowerCase() !== email) {
    return { error: "mismatch" };
  }

  await setOrderAccessCookie(order.id, secret);

  // redirect() throws NEXT_REDIRECT (its return type is `never`), so it must run
  // after the cookie is set and outside any try/catch. Returned so this function
  // has a terminating statement; the value is never actually produced. Link by
  // the canonical order number.
  return redirect({ href: `/orders/${order.orderNumber}`, locale });
}

// Backs the "View your order" button on the checkout success page. The Stripe
// Checkout session id (an unguessable capability only the purchaser holds)
// stands in for the email gate: we resolve the order from it, set the same
// access cookie as above, and redirect to the order by its short number. The id
// travels in the POST body, so it never lands in a new URL. Unknown sessions
// fall back to the email gate via the /orders lookup page.
export async function openOrderFromCheckout(formData: FormData): Promise<void> {
  const localeRaw = String(formData.get("locale") ?? "");
  const locale = isLocale(localeRaw) ? localeRaw : routing.defaultLocale;
  const sessionId = String(formData.get("session_id") ?? "");

  const secret = orderAccessSecret();
  if (!secret && env.DATABASE_URL) {
    console.error(
      "[orders] ORDER_ACCESS_SECRET is not configured — cannot issue order access cookie."
    );
  }
  let order = null;
  if (sessionId && secret) {
    try {
      order = await getOrderBySessionId(sessionId);
    } catch {
      order = null;
    }
  }
  if (!order || !secret) return redirect({ href: "/orders", locale });

  await setOrderAccessCookie(order.id, secret);
  return redirect({ href: `/orders/${order.orderNumber}`, locale });
}
