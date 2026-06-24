import { neon } from "@neondatabase/serverless";

// Seed the orders table with a handful of realistic sample orders. Amounts are
// in the currency's smallest unit (cents), matching how Stripe reports them.
//
// Idempotent: each order uses a deterministic, fake Stripe session id and we
// ON CONFLICT DO NOTHING on stripe_session_id, so re-running won't duplicate.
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

let inserted = 0;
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
  if (rows.length > 0) {
    inserted++;
    console.log(`inserted ${o.stripeSessionId} -> ${rows[0].id}`);
  } else {
    console.log(`skipped ${o.stripeSessionId} (already exists)`);
  }
}

const total = await sql`SELECT count(*)::int AS n FROM orders`;
console.log(`\nSeed complete. Inserted ${inserted} new order(s). orders table now has ${total[0].n} row(s).`);
