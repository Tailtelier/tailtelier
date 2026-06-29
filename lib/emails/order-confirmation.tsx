import {
  Body,
  Button,
  Container,
  Column,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { OrderItem, ShippingDetails } from "@/lib/db/schema";

export type OrderConfirmationProps = {
  // The order's reference, shown verbatim. Persisted orders pass their short
  // order number (e.g. "TT-7K3P9-QX4MN"); the database-less path passes a Stripe
  // session id. (formatOrderNumber also still shortens a bare UUID for any
  // legacy caller that passes one.)
  orderRef: string;
  customerName?: string | null;
  customerEmail?: string | null;
  // When the order was placed; accepts a Date or Unix seconds (Stripe's format).
  placedAt?: Date | number | null;
  // Public URL to view the order (the /orders/[id] page). When omitted (e.g. no
  // public site URL configured, or no database to persist the order against) the
  // CTA button is hidden.
  orderUrl?: string | null;
  items: OrderItem[];
  amountTotal: number | null;
  // ISO 4217 currency code (lowercase, as Stripe reports it), e.g. "usd".
  currency: string | null;
  shipping?: ShippingDetails | null;
  // Absolute URL to the brand logo (the wordmark image hosted at /logo.png).
  // When set, the header renders the logo in place of the text title; when
  // omitted (no public site URL) it falls back to the inline paw mark + wordmark.
  logoUrl?: string | null;
};

// --- Theme: a dark, warm take on Tailtelier's identity (gold + serif). -------
const c = {
  bg: "#14110e", // deep warm black
  card: "#1e1a16",
  inset: "#232019",
  border: "#35302a",
  gold: "#c8a064",
  text: "#f4ede1",
  muted: "#a89d8b",
  faint: "#7c7263",
  buttonBg: "#f4ede1",
  buttonText: "#14110e",
};
const serif = "'Fraunces', Georgia, 'Times New Roman', serif";
const sans =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// Format a Stripe minor-unit amount (e.g. cents) in the order currency.
export function formatMoney(minorUnits: number, currency: string | null): string {
  const value = minorUnits / 100;
  if (currency) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
      }).format(value);
    } catch {
      // Unknown currency code — fall through to plain formatting.
    }
  }
  return `$${value.toFixed(2)}`;
}

export function formatDate(placedAt: Date | number | null | undefined): string | null {
  if (placedAt == null) return null;
  // Stripe reports timestamps in Unix seconds; Date expects milliseconds.
  const date =
    placedAt instanceof Date ? placedAt : new Date(placedAt * 1000);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}

export function firstName(name: string | null | undefined): string | null {
  if (!name) return null;
  return name.trim().split(/\s+/)[0] || null;
}

// A short, human-friendly order number for display. Persisted order ids are
// UUIDs; we surface the first segment — exactly as the on-site order page does
// (`Order #{id.slice(0, 8)}`) — so the customer sees the same short reference in
// the email and on the site. A non-UUID ref (a Stripe session id, used on the
// database-less path where there's no order page) is shown verbatim.
export function formatOrderNumber(orderRef: string): string {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      orderRef
    );
  return isUuid ? `#${orderRef.slice(0, 8)}` : orderRef;
}

// Tailtelier paw mark (mirrors components/Logo.tsx), inlined with an explicit
// gold fill for the email. Used as the fallback brand mark when no hosted logo
// URL is available. Note: some clients (notably Gmail) strip inline SVG.
function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M16 28c6 0 10-4 10-9 0-4-3-7-6-7-2 0-3 1-4 1s-2-1-4-1c-3 0-6 3-6 7 0 5 4 9 10 9z"
        fill={c.gold}
      />
      <circle cx="9" cy="9" r="2.4" fill={c.gold} />
      <circle cx="16" cy="6.5" r="2.6" fill={c.gold} />
      <circle cx="23" cy="9" r="2.4" fill={c.gold} />
    </svg>
  );
}

// Brand header shared across the transactional emails. The logo image (hosted
// at /logo.png) already includes the brand name and tagline, so it stands in
// for the text title. Falls back to the inline paw mark + wordmark when no
// absolute logoUrl is available — email clients need an absolute URL for <Img>.
export function BrandHeader({ logoUrl }: { logoUrl?: string | null }) {
  return (
    <Section style={{ textAlign: "center", padding: "8px 0 4px" }}>
      {logoUrl ? (
        <Img
          src={logoUrl}
          alt="Tailtelier — Handcrafted Pet Keepsakes"
          height="40"
          style={{ height: "40px", width: "auto", margin: "0 auto" }}
        />
      ) : (
        <>
          <BrandMark />
          <Text style={wordmark}>Tailtelier</Text>
        </>
      )}
    </Section>
  );
}

// Order confirmation / receipt email, sent after checkout.session.completed.
export function OrderConfirmationEmail({
  orderRef,
  customerName,
  customerEmail,
  placedAt,
  orderUrl,
  items,
  amountTotal,
  currency,
  shipping,
  logoUrl,
}: OrderConfirmationProps) {
  const address = shipping?.address;
  const greetingName = firstName(customerName);
  const placed = formatDate(placedAt);

  return (
    <Html>
      <Head />
      <Preview>Your Tailtelier order is confirmed ✦</Preview>
      <Body style={body}>
        <Container style={container}>
          <BrandHeader logoUrl={logoUrl} />

          <Heading style={h1}>Order confirmed</Heading>
          <Text style={greeting}>
            {greetingName ? `Hi ${greetingName}, ` : "Hi there, "}
            we&apos;re starting on your order.
          </Text>
          <Text style={meta}>
            Order{" "}
            <span style={{ color: c.text, fontWeight: 600 }}>
              {formatOrderNumber(orderRef)}
            </span>
            {placed ? ` · Placed ${placed}` : ""}
          </Text>

          {orderUrl && (
            <Section style={{ textAlign: "center", padding: "8px 0 24px" }}>
              <Button href={orderUrl} style={button}>
                View your order
              </Button>
            </Section>
          )}

          {/* Order details */}
          <Section style={inset}>
            <Row style={detailRow}>
              <Column style={detailKey}>Order ID</Column>
              <Column style={detailVal}>{formatOrderNumber(orderRef)}</Column>
            </Row>
            {customerEmail && (
              <Row>
                <Column style={detailKey}>Email</Column>
                <Column style={detailVal}>{customerEmail}</Column>
              </Row>
            )}
          </Section>
          <Text style={tip}>Keep this email for your records.</Text>

          <Hr style={hr} />
          <Text style={sectionLabel}>YOUR ITEMS</Text>

          <Section style={card}>
            {items.map((item, i) => (
              <Row key={i} style={i < items.length - 1 ? itemRowBorder : itemRow}>
                <Column>
                  <Text style={itemName}>{item.name}</Text>
                  {item.metal && <Text style={itemMeta}>{item.metal}</Text>}
                  <Text style={itemMeta}>Qty {item.quantity}</Text>
                </Column>
                <Column align="right" style={{ verticalAlign: "top" }}>
                  <Text style={itemPrice}>
                    {formatMoney(item.unitAmount * item.quantity, currency)}
                  </Text>
                </Column>
              </Row>
            ))}

            {amountTotal != null && (
              <>
                <Hr style={hrInset} />
                <Row>
                  <Column>
                    <Text style={totalLabel}>Total</Text>
                  </Column>
                  <Column align="right">
                    <Text style={totalValue}>
                      {formatMoney(amountTotal, currency)}
                    </Text>
                  </Column>
                </Row>
              </>
            )}
          </Section>

          {address && (
            <Section style={card}>
              <Text style={sectionLabel}>SHIPPING TO</Text>
              {shipping?.name && <Text style={addressLine}>{shipping.name}</Text>}
              {address.line1 && <Text style={addressLine}>{address.line1}</Text>}
              {address.line2 && <Text style={addressLine}>{address.line2}</Text>}
              <Text style={addressLine}>
                {[address.city, address.state, address.postalCode]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
              {address.country && <Text style={addressLine}>{address.country}</Text>}
            </Section>
          )}

          <Text style={footer}>
            Questions? Just reply to this email — we&apos;re happy to help.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderConfirmationEmail;

const body: React.CSSProperties = {
  backgroundColor: c.bg,
  fontFamily: sans,
  margin: 0,
  padding: "32px 0",
};

const container: React.CSSProperties = {
  backgroundColor: c.card,
  border: `1px solid ${c.border}`,
  borderRadius: "16px",
  margin: "0 auto",
  maxWidth: "560px",
  padding: "32px",
};

const wordmark: React.CSSProperties = {
  color: c.gold,
  fontFamily: serif,
  fontSize: "24px",
  fontWeight: 600,
  letterSpacing: "0.14em",
  margin: "4px 0 0",
  textTransform: "uppercase",
};

const h1: React.CSSProperties = {
  color: c.text,
  fontFamily: serif,
  fontSize: "30px",
  fontWeight: 600,
  margin: "20px 0 6px",
  textAlign: "center",
};

const greeting: React.CSSProperties = {
  color: c.muted,
  fontSize: "15px",
  lineHeight: "22px",
  margin: "0 0 4px",
  textAlign: "center",
};

const meta: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  margin: "0 0 4px",
  textAlign: "center",
};

const button: React.CSSProperties = {
  backgroundColor: c.buttonBg,
  borderRadius: "999px",
  color: c.buttonText,
  display: "inline-block",
  fontSize: "15px",
  fontWeight: 600,
  padding: "13px 30px",
  textDecoration: "none",
};

const inset: React.CSSProperties = {
  backgroundColor: c.inset,
  border: `1px solid ${c.border}`,
  borderRadius: "10px",
  padding: "4px 18px",
};

const detailRow: React.CSSProperties = {
  borderBottom: `1px solid ${c.border}`,
};

const detailKey: React.CSSProperties = {
  color: c.muted,
  fontSize: "13px",
  padding: "12px 0",
  width: "110px",
};

const detailVal: React.CSSProperties = {
  color: c.text,
  fontSize: "14px",
  fontWeight: 600,
  padding: "12px 0",
};

const tip: React.CSSProperties = {
  color: c.faint,
  fontSize: "12px",
  margin: "10px 0 0",
  textAlign: "center",
};

const hr: React.CSSProperties = {
  borderColor: c.border,
  margin: "28px 0 16px",
};

const hrInset: React.CSSProperties = {
  borderColor: c.border,
  margin: "12px 0",
};

const sectionLabel: React.CSSProperties = {
  color: c.faint,
  fontSize: "12px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  margin: "0 0 12px",
};

const card: React.CSSProperties = {
  backgroundColor: c.inset,
  border: `1px solid ${c.border}`,
  borderRadius: "12px",
  margin: "0 0 16px",
  padding: "18px 20px",
};

const itemRow: React.CSSProperties = { padding: "4px 0" };

const itemRowBorder: React.CSSProperties = {
  borderBottom: `1px solid ${c.border}`,
  paddingBottom: "14px",
  marginBottom: "14px",
};

const itemName: React.CSSProperties = {
  color: c.text,
  fontSize: "15px",
  fontWeight: 600,
  margin: "0",
};

const itemMeta: React.CSSProperties = {
  color: c.muted,
  fontSize: "13px",
  margin: "3px 0 0",
};

const itemPrice: React.CSSProperties = {
  color: c.text,
  fontSize: "15px",
  fontWeight: 600,
  margin: "0",
};

const totalLabel: React.CSSProperties = {
  color: c.text,
  fontSize: "15px",
  fontWeight: 600,
  margin: "0",
};

const totalValue: React.CSSProperties = {
  color: c.gold,
  fontSize: "16px",
  fontWeight: 700,
  margin: "0",
};

const addressLine: React.CSSProperties = {
  color: c.text,
  fontSize: "14px",
  lineHeight: "21px",
  margin: "0",
};

const footer: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "20px 0 0",
  textAlign: "center",
};
