import Stripe from "stripe";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getProduct } from "@/lib/products";
import { env } from "@/lib/env";
import { buildPhotoMetadata } from "@/lib/orders/photo-metadata";
import {
  DEFAULT_DESIGN_MODE,
  DESIGN_LINE_METADATA_KEY,
  DESIGN_MODE_METADATA_KEY,
  DESIGN_MODES,
  type DesignMode,
} from "@/lib/orders/design-mode";
import { routing, type Locale } from "@/i18n/routing";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import zhTW from "@/messages/zh-TW.json";
import { router, publicProcedure } from "../init";

// The wire contract for a single cart line. Bounds that were previously
// patched up imperatively in the route (qty clamping, non-empty cart) are now
// declared here, so an invalid payload is rejected at the edge with a typed,
// field-level error instead of being silently coerced.
export const checkoutItemSchema = z.object({
  slug: z.string().min(1),
  metal: z.string().min(1),
  qty: z.number().int().min(1).max(99),
  photo: z.string().optional(),
  // Public URL of the uploaded photo in Blob storage, when storage is enabled.
  // Restricted to http(s): this value is client-supplied and later rendered as
  // an <a href>/<img src> on both the customer's and the studio admin's order
  // pages, so a bare `z.url()` (which accepts `javascript:`/`data:` schemes)
  // would be a stored-XSS sink. Mirrors `trackingUrlSchema` in routers/orders.ts.
  photoUrl: z.url({ protocol: /^https?$/ }).optional(),
});

export const checkoutInputSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "Your cart is empty."),
  // Order-level design-confirmation choice. Optional (defaulting to design
  // preview) so a client that predates the option keeps the original flow.
  designMode: z.enum(DESIGN_MODES).default(DEFAULT_DESIGN_MODE),
  // The storefront locale, used only to localize the design-mode note shown
  // on the Stripe Checkout page. Falls back to the default locale.
  locale: z.enum(routing.locales).optional(),
});

const CHECKOUT_MESSAGES: Record<Locale, typeof en> = {
  en,
  es,
  "zh-TW": zhTW,
};

// The note shown on Stripe Checkout naming the order's design option (Design
// with Us / Leave It to Us) and what it means. Exported for unit testing.
export function designModeCheckoutNote(
  mode: DesignMode,
  locale: Locale = routing.defaultLocale
): string {
  const messages = CHECKOUT_MESSAGES[locale] ?? en;
  return messages.designMode.checkoutNote[mode];
}

// The $0 order-summary line naming the design option, so it shows on the left
// side of Stripe Checkout next to the products. Exported for unit testing.
export function designModeCheckoutLine(
  mode: DesignMode,
  locale: Locale = routing.defaultLocale
): { name: string; description: string } {
  const messages = CHECKOUT_MESSAGES[locale] ?? en;
  return messages.designMode.checkoutLine[mode];
}

// The small icon beside that line (the same glyph as the cart summary), served
// from public/checkout/. Stripe fetches line-item images itself, so only a
// public https origin works; on localhost the line simply shows no icon.
const DESIGN_LINE_ICONS: Record<DesignMode, string> = {
  preview: "/checkout/design-with-us.png",
  skip: "/checkout/leave-it-to-us.png",
};

export function designModeCheckoutImages(
  mode: DesignMode,
  origin: string
): string[] | undefined {
  let url: URL;
  try {
    url = new URL(DESIGN_LINE_ICONS[mode], origin);
  } catch {
    return undefined;
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return url.protocol === "https:" && !local ? [url.toString()] : undefined;
}

// Types derived from the schemas — the single source of truth shared by the
// router and any caller that wants to construct a request.
export type CheckoutItem = z.infer<typeof checkoutItemSchema>;
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export const checkoutRouter = router({
  create: publicProcedure
    .input(checkoutInputSchema)
    .mutation(async ({ input, ctx }) => {
      const secret = env.STRIPE_SECRET_KEY;
      if (!secret) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message:
            "Stripe is not configured. Add a real STRIPE_SECRET_KEY to .env.local.",
        });
      }

      const stripe = new Stripe(secret);

      // Build line items from trusted server-side product data — never trust
      // prices sent by the client.
      const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
      for (const item of input.items) {
        const product = getProduct(item.slug);
        if (!product) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Unknown product: ${item.slug}`,
          });
        }
        const metal = product.metals.includes(item.metal)
          ? item.metal
          : product.metals[0];

        line_items.push({
          quantity: item.qty,
          price_data: {
            currency: "usd",
            unit_amount: product.priceFrom * 100,
            product_data: {
              name: product.name,
              description: `Metal: ${metal}${item.photo ? ` · Photo: ${item.photo}` : ""}`,
            },
          },
        });
      }

      const origin =
        ctx.headers.get("origin") ??
        env.NEXT_PUBLIC_SITE_URL ??
        "http://localhost:4321";

      // The order-level design option, listed last as a $0 line so it appears
      // in Stripe's order summary without changing the total. Kept after the
      // products so their indexes (used for photo metadata) are unchanged.
      line_items.push({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: 0,
          product_data: {
            ...designModeCheckoutLine(input.designMode, input.locale),
            images: designModeCheckoutImages(input.designMode, origin),
          },
        },
      });
      const designLineIndex = line_items.length - 1;

      // Stash each line's uploaded photo (URL + file name) in the session
      // metadata, keyed by line index, so the webhook can re-attach it to the
      // persisted order — Stripe doesn't echo our product_data back structured.
      const designNote = designModeCheckoutNote(
        input.designMode,
        input.locale
      );

      // Two keys are reserved for the order-level design option: the choice
      // itself (persisted on the order) and the index of its summary line (so
      // the webhook can leave that line out of the order's items).
      const metadata: Record<string, string> = {
        ...buildPhotoMetadata(input.items, 48),
        [DESIGN_MODE_METADATA_KEY]: input.designMode,
        [DESIGN_LINE_METADATA_KEY]: String(designLineIndex),
      };

      try {
        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          line_items,
          metadata,
          success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/shop`,
          shipping_address_collection: {
            allowed_countries: ["US", "CA", "GB", "AU"],
          },
          automatic_tax: { enabled: false },
          // State on the Stripe-hosted page which design option this order
          // uses (Design with Us / Leave It to Us). Shown twice: above the
          // shipping address — near the top of the form, where it's seen —
          // and again beside the pay button as a final reminder.
          custom_text: {
            shipping_address: { message: designNote },
            submit: { message: designNote },
          },
        });

        if (!session.url) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "Stripe did not return a checkout URL.",
          });
        }

        // Typed success payload — callers receive `{ url: string }`.
        return { url: session.url };
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        const message = err instanceof Error ? err.message : "Stripe error";
        throw new TRPCError({ code: "BAD_GATEWAY", message });
      }
    }),
});
