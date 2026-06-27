import Stripe from "stripe";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getProduct } from "@/lib/products";
import { env } from "@/lib/env";
import { buildPhotoMetadata } from "@/lib/orders/photo-metadata";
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
});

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

      // Stash each line's uploaded photo (URL + file name) in the session
      // metadata, keyed by line index, so the webhook can re-attach it to the
      // persisted order — Stripe doesn't echo our product_data back structured.
      const metadata = buildPhotoMetadata(input.items);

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
