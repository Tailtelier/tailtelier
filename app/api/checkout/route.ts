import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getProduct } from "@/lib/products";

type IncomingItem = {
  slug: string;
  metal: string;
  qty: number;
  photo?: string;
};

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || secret.startsWith("sk_test_REPLACE")) {
    return NextResponse.json(
      {
        error:
          "Stripe is not configured. Add a real STRIPE_SECRET_KEY to .env.local.",
      },
      { status: 500 }
    );
  }

  const stripe = new Stripe(secret);

  let items: IncomingItem[];
  try {
    const body = await req.json();
    items = body.items;
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("empty cart");
    }
  } catch {
    return NextResponse.json({ error: "Invalid cart payload." }, { status: 400 });
  }

  // Build line items from trusted server-side product data — never trust
  // prices sent by the client.
  const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  for (const item of items) {
    const product = getProduct(item.slug);
    if (!product) {
      return NextResponse.json(
        { error: `Unknown product: ${item.slug}` },
        { status: 400 }
      );
    }
    const qty = Math.max(1, Math.min(99, Math.floor(item.qty || 1)));
    const metal = product.metals.includes(item.metal)
      ? item.metal
      : product.metals[0];

    line_items.push({
      quantity: qty,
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
    req.headers.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:4321";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart`,
      shipping_address_collection: { allowed_countries: ["US", "CA", "GB", "AU"] },
      automatic_tax: { enabled: false },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
