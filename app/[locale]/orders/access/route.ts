import { cookies, headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { getOrderBySessionId } from "@/lib/db/orders";
import {
  ORDER_COOKIE,
  ORDER_ACCESS_TTL_MS,
  createOrderAccess,
  orderAccessSecret,
} from "@/lib/orders/access";

export const dynamic = "force-dynamic";

// "View your order" target on the checkout success page. The customer has just
// paid, and the Stripe Checkout session id in the success URL is an
// unguessable capability only they hold — so it stands in for the email gate
// (see requestOrderAccess in ../actions.ts). We resolve the order from that
// session id, mint the same signed order-access cookie, and send them straight
// to the order page. A missing/unknown session falls back to the email gate by
// redirecting to the order lookup page.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string }> }
): Promise<never> {
  const { locale: localeRaw } = await params;
  const locale: Locale = (routing.locales as readonly string[]).includes(localeRaw)
    ? (localeRaw as Locale)
    : routing.defaultLocale;

  const sessionId = new URL(request.url).searchParams.get("session_id");
  const secret = orderAccessSecret();

  let order: Awaited<ReturnType<typeof getOrderBySessionId>> = null;
  if (sessionId && secret) {
    try {
      order = await getOrderBySessionId(sessionId);
    } catch {
      order = null;
    }
  }

  if (!order || !secret) {
    return redirect({ href: "/orders", locale });
  }

  const token = await createOrderAccess(order.id, secret, Date.now());
  (await cookies()).set(ORDER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: Math.floor(ORDER_ACCESS_TTL_MS / 1000),
  });

  return redirect({ href: `/orders/${order.orderNumber}`, locale });
}
