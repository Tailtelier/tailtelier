import {
  Body,
  Container,
  Column,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { OrderItem, ShippingDetails } from "@/lib/db/schema";

export type OrderConfirmationProps = {
  // Stripe session id, shown as a human-facing order reference.
  orderRef: string;
  items: OrderItem[];
  amountTotal: number | null;
  // ISO 4217 currency code (lowercase, as Stripe reports it), e.g. "usd".
  currency: string | null;
  shipping?: ShippingDetails | null;
};

// Format a Stripe minor-unit amount (e.g. cents) in the order currency.
// Falls back to a plain decimal if the currency code is missing/unknown.
function formatMoney(minorUnits: number, currency: string | null): string {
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

// Order confirmation / receipt email, sent after checkout.session.completed.
// Built with React Email primitives so it renders to email-safe HTML with a
// text fallback when handed to Resend.
export function OrderConfirmationEmail({
  orderRef,
  items,
  amountTotal,
  currency,
  shipping,
}: OrderConfirmationProps) {
  const address = shipping?.address;

  return (
    <Html>
      <Head />
      <Preview>Your Tailtelier order is confirmed ✦</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Thank you for your order ✦</Heading>
          <Text style={paragraph}>
            We&apos;ve received your order and it&apos;s being prepared. Here&apos;s a
            summary for your records.
          </Text>

          <Section style={card}>
            {items.map((item, i) => (
              <Row key={i} style={itemRow}>
                <Column>
                  <Text style={itemName}>
                    {item.name}
                    {item.metal ? ` — ${item.metal}` : ""}
                  </Text>
                  <Text style={itemMeta}>Qty {item.quantity}</Text>
                </Column>
                <Column align="right">
                  <Text style={itemPrice}>
                    {formatMoney(item.unitAmount * item.quantity, currency)}
                  </Text>
                </Column>
              </Row>
            ))}

            {amountTotal != null && (
              <>
                <Hr style={hr} />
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
              <Text style={sectionTitle}>Shipping to</Text>
              {shipping?.name && <Text style={addressLine}>{shipping.name}</Text>}
              {address.line1 && <Text style={addressLine}>{address.line1}</Text>}
              {address.line2 && <Text style={addressLine}>{address.line2}</Text>}
              <Text style={addressLine}>
                {[address.city, address.state, address.postalCode]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
              {address.country && (
                <Text style={addressLine}>{address.country}</Text>
              )}
            </Section>
          )}

          <Text style={footer}>
            Order reference: {orderRef}
            <br />
            Questions? Just reply to this email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderConfirmationEmail;

const body: React.CSSProperties = {
  backgroundColor: "#f6f5f2",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  padding: "24px 0",
};

const container: React.CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "12px",
  margin: "0 auto",
  maxWidth: "520px",
  padding: "32px",
};

const h1: React.CSSProperties = {
  fontSize: "24px",
  fontWeight: 600,
  margin: "0 0 8px",
};

const paragraph: React.CSSProperties = {
  color: "#444",
  fontSize: "15px",
  lineHeight: "22px",
  margin: "0 0 24px",
};

const card: React.CSSProperties = {
  backgroundColor: "#faf9f7",
  borderRadius: "10px",
  margin: "0 0 16px",
  padding: "16px 20px",
};

const itemRow: React.CSSProperties = { margin: "0 0 8px" };

const itemName: React.CSSProperties = {
  fontSize: "15px",
  fontWeight: 500,
  margin: "0",
};

const itemMeta: React.CSSProperties = {
  color: "#888",
  fontSize: "13px",
  margin: "2px 0 0",
};

const itemPrice: React.CSSProperties = {
  fontSize: "15px",
  margin: "0",
};

const hr: React.CSSProperties = {
  borderColor: "#eee",
  margin: "12px 0",
};

const totalLabel: React.CSSProperties = {
  fontSize: "15px",
  fontWeight: 600,
  margin: "0",
};

const totalValue: React.CSSProperties = {
  fontSize: "15px",
  fontWeight: 600,
  margin: "0",
};

const sectionTitle: React.CSSProperties = {
  color: "#888",
  fontSize: "12px",
  fontWeight: 600,
  letterSpacing: "0.05em",
  margin: "0 0 8px",
  textTransform: "uppercase",
};

const addressLine: React.CSSProperties = {
  fontSize: "14px",
  lineHeight: "20px",
  margin: "0",
};

const footer: React.CSSProperties = {
  color: "#888",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "16px 0 0",
};
