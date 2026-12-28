-- Add the short, customer-facing order number (see lib/orders/order-number.ts).
-- The column is NOT NULL + UNIQUE, so existing rows must be backfilled before
-- the constraints can hold. drizzle-kit can't express a data backfill, so this
-- migration is hand-extended: add the column nullable, generate a reference for
-- every existing row, then enforce NOT NULL and uniqueness.
ALTER TABLE "orders" ADD COLUMN "order_number" text;--> statement-breakpoint

-- Backfill: mint a random Crockford-base32 reference (matching the app's
-- format, e.g. "TT-7K3P9-QX4MN") for each pre-existing order, retrying on the
-- astronomically unlikely collision. random() is fine here — these legacy rows
-- are already reachable by their UUID; new rows get crypto-grade references from
-- the application.
DO $$
DECLARE
  r RECORD;
  alphabet text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  body text;
  i int;
  candidate text;
BEGIN
  FOR r IN SELECT id FROM "orders" WHERE "order_number" IS NULL LOOP
    LOOP
      body := '';
      FOR i IN 1..10 LOOP
        body := body || substr(alphabet, 1 + floor(random() * 32)::int, 1);
      END LOOP;
      candidate := 'TT-' || substr(body, 1, 5) || '-' || substr(body, 6, 5);
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM "orders" WHERE "order_number" = candidate
      );
    END LOOP;
    UPDATE "orders" SET "order_number" = candidate WHERE id = r.id;
  END LOOP;
END $$;--> statement-breakpoint

ALTER TABLE "orders" ALTER COLUMN "order_number" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_order_number_unique" UNIQUE("order_number");
