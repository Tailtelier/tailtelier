import { neon } from "@neondatabase/serverless";

// Seed the orders table (and each order's confirmation conversation) with a
// handful of realistic samples. Amounts are in the currency's smallest unit
// (cents), matching how Stripe reports them.
//
// Idempotent:
//   - orders use deterministic, fake Stripe session ids and ON CONFLICT DO
//     NOTHING on stripe_session_id, so re-running won't duplicate them.
//   - messages are only inserted for an order that currently has none, so
//     re-runs won't pile up duplicate conversations.
const sql = neon(process.env.DATABASE_URL);

const orders = [
  {
    stripeSessionId: "cs_test_seed_0001",
    stripePaymentIntentId: "pi_test_seed_0001",
    email: "amelia.hart@example.com",
    status: "pending",
    amountTotal: 4900,
    currency: "usd",
    items: [
      { name: "Pet Collar Tags", metal: "Stainless steel", quantity: 1, unitAmount: 4900 },
    ],
    shipping: {
      name: "Amelia Hart",
      address: {
        line1: "412 Juniper Lane",
        line2: null,
        city: "Portland",
        state: "OR",
        postalCode: "97205",
        country: "US",
      },
    },
  },
  {
    stripeSessionId: "cs_test_seed_0002",
    stripePaymentIntentId: "pi_test_seed_0002",
    email: "marcus.lee@example.com",
    status: "confirmed",
    amountTotal: 13800,
    currency: "usd",
    items: [
      { name: "Necklaces", metal: "18k gold-plated", quantity: 1, unitAmount: 6900 },
      { name: "Keychains", metal: "Stainless steel", quantity: 1, unitAmount: 4400 },
      { name: "Pet Collar Tags", metal: "Stainless steel", quantity: 1, unitAmount: 2500 },
    ],
    shipping: {
      name: "Marcus Lee",
      address: {
        line1: "88 Beacon Street",
        line2: "Apt 5C",
        city: "Boston",
        state: "MA",
        postalCode: "02108",
        country: "US",
      },
    },
  },
  {
    stripeSessionId: "cs_test_seed_0003",
    stripePaymentIntentId: "pi_test_seed_0003",
    email: "sofia.romano@example.com",
    status: "paid",
    amountTotal: 11800,
    currency: "usd",
    items: [
      { name: "Bracelets", metal: "18k gold-plated", quantity: 2, unitAmount: 5900 },
    ],
    shipping: {
      name: "Sofia Romano",
      address: {
        line1: "27 Greenwich Avenue",
        line2: null,
        city: "New York",
        state: "NY",
        postalCode: "10014",
        country: "US",
      },
    },
  },
  {
    stripeSessionId: "cs_test_seed_0004",
    stripePaymentIntentId: "pi_test_seed_0004",
    email: "oliver.bennett@example.co.uk",
    status: "confirmed",
    amountTotal: 6900,
    currency: "gbp",
    items: [
      { name: "Necklaces", metal: "Sterling silver", quantity: 1, unitAmount: 6900 },
    ],
    shipping: {
      name: "Oliver Bennett",
      address: {
        line1: "14 Marlborough Road",
        line2: null,
        city: "London",
        state: null,
        postalCode: "SW19 2HP",
        country: "GB",
      },
    },
  },
  {
    stripeSessionId: "cs_test_seed_0005",
    stripePaymentIntentId: "pi_test_seed_0005",
    email: "hana.kim@example.com",
    status: "pending",
    amountTotal: 8800,
    currency: "usd",
    items: [
      { name: "Keychains", metal: "18k gold-plated", quantity: 2, unitAmount: 4400 },
    ],
    shipping: {
      name: "Hana Kim",
      address: {
        line1: "1530 Pine Street",
        line2: "Unit 3",
        city: "Seattle",
        state: "WA",
        postalCode: "98101",
        country: "US",
      },
    },
  },
  {
    stripeSessionId: "cs_test_seed_0006",
    stripePaymentIntentId: null,
    email: "guest.shopper@example.com",
    status: "paid",
    amountTotal: 4900,
    currency: "usd",
    items: [
      { name: "Pet Collar Tags", metal: "Sterling silver", quantity: 1, unitAmount: 4900 },
    ],
    shipping: null,
  },
];

// The confirmation conversation for each order, keyed by Stripe session id.
// Each message carries a minute offset from the order's `at` anchor so the
// thread renders in order (messages are sorted by created_at). pending orders
// have an in-progress thread; confirmed orders have a thread that ends in
// confirmation; the legacy "paid" orders have no thread.
const conversations = {
  cs_test_seed_0001: {
    at: "2026-06-20T15:00:00Z",
    messages: [
      { sender: "studio", min: 0, body: "Hi Amelia! We've received your order for a Pet Collar Tag ✦ Before we start engraving, could you confirm the photo you'd like us to use, plus the name and phone number for the back?" },
      { sender: "customer", min: 42, body: "Hi! Please use the photo of Biscuit (the golden retriever) I uploaded at checkout. Engrave \"BISCUIT\" with my number 503-555-0142 on the back." },
      { sender: "studio", min: 55, body: "Perfect, thank you! We'll trace a proof from Biscuit's photo and share it here for your approval shortly." },
    ],
  },
  cs_test_seed_0002: {
    at: "2026-06-18T09:30:00Z",
    messages: [
      { sender: "studio", min: 0, body: "Hi Marcus! Thanks for your order. We'd love to confirm a few details before crafting your necklace, keychain, and collar tag. Which pet photo should we use for each piece?" },
      { sender: "customer", min: 38, body: "Use the close-up of Mochi for the necklace and keychain. The collar tag should have Mochi's name and my number, 617-555-0188." },
      { sender: "studio", min: 51, body: "Got it. For the necklace, would you like the included engraved message on the reverse?" },
      { sender: "customer", min: 70, body: "Yes please — engrave \"Always by my side\" on the back of the necklace." },
      { sender: "studio", min: 240, body: "Wonderful. Here's the proof for all three pieces — does everything look good to confirm?" },
      { sender: "customer", min: 305, body: "They look amazing, confirmed! 🐾" },
      { sender: "studio", min: 312, body: "Thank you, Marcus! Your order is now confirmed and heading into the studio. ✦" },
    ],
  },
  cs_test_seed_0004: {
    at: "2026-06-19T11:15:00Z",
    messages: [
      { sender: "studio", min: 0, body: "Hello Oliver! Thanks for ordering a sterling silver necklace. Could you confirm which photo you'd like us to engrave?" },
      { sender: "customer", min: 64, body: "Please use the portrait of Luna I uploaded. No message on the reverse, thanks." },
      { sender: "studio", min: 180, body: "Lovely. Sharing a proof of Luna's portrait now — happy to confirm whenever you're ready." },
      { sender: "customer", min: 220, body: "Looks perfect, please go ahead!" },
      { sender: "studio", min: 226, body: "Confirmed — thank you, Oliver! ✦" },
    ],
  },
  cs_test_seed_0005: {
    at: "2026-06-23T16:45:00Z",
    messages: [
      { sender: "studio", min: 0, body: "Hi Hana! We've received your order for two 18k gold-plated keychains. Which photo(s) would you like engraved, and should we add any names? Reply here and we'll prepare your proof." },
    ],
  },
};

let inserted = 0;
let messagesInserted = 0;
for (const o of orders) {
  const rows = await sql`
    INSERT INTO orders (
      stripe_session_id, stripe_payment_intent_id, email, status,
      amount_total, currency, items, shipping
    ) VALUES (
      ${o.stripeSessionId}, ${o.stripePaymentIntentId}, ${o.email}, ${o.status},
      ${o.amountTotal}, ${o.currency},
      ${JSON.stringify(o.items)}::jsonb,
      ${o.shipping === null ? null : JSON.stringify(o.shipping)}::jsonb
    )
    ON CONFLICT (stripe_session_id) DO NOTHING
    RETURNING id
  `;

  // Resolve the order id whether it was just inserted or already existed, so
  // we can attach its conversation in both cases.
  let orderId = rows[0]?.id;
  if (rows.length > 0) {
    inserted++;
    console.log(`inserted order ${o.stripeSessionId} -> ${orderId}`);
  } else {
    const existing = await sql`
      SELECT id FROM orders WHERE stripe_session_id = ${o.stripeSessionId} LIMIT 1
    `;
    orderId = existing[0]?.id;
    console.log(`skipped order ${o.stripeSessionId} (already exists)`);
  }

  const convo = conversations[o.stripeSessionId];
  if (!orderId || !convo) continue;

  // Only seed messages if this order has none, so re-runs don't duplicate.
  const [{ n }] = await sql`
    SELECT count(*)::int AS n FROM order_messages WHERE order_id = ${orderId}
  `;
  if (n > 0) {
    console.log(`  skipped messages (order already has ${n})`);
    continue;
  }

  const base = new Date(convo.at).getTime();
  for (const m of convo.messages) {
    const createdAt = new Date(base + m.min * 60_000).toISOString();
    await sql`
      INSERT INTO order_messages (order_id, sender, body, created_at)
      VALUES (${orderId}, ${m.sender}, ${m.body}, ${createdAt})
    `;
    messagesInserted++;
  }
  console.log(`  seeded ${convo.messages.length} message(s)`);
}

const [{ n: orderCount }] = await sql`SELECT count(*)::int AS n FROM orders`;
const [{ n: msgCount }] = await sql`SELECT count(*)::int AS n FROM order_messages`;
console.log(
  `\nSeed complete. Inserted ${inserted} new order(s) and ${messagesInserted} new message(s).` +
    ` orders=${orderCount} row(s), order_messages=${msgCount} row(s).`
);
