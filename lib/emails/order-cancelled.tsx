import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "@react-email/components";
import {
  BrandHeader,
  firstName,
  formatMoney,
  formatOrderNumber,
} from "@/lib/emails/order-confirmation";

export type OrderCancelledProps = {
  // The order's identifier, shown as a human-friendly order number (same
  // formatting as the confirmation email).
  orderRef: string;
  customerName?: string | null;
  // Public URL to view the order (the /orders/[id] page). When omitted the
  // "view your order" link is hidden.
  orderUrl?: string | null;
  // Whether a refund was issued as part of the cancellation. When true, the
  // email tells the customer the amount has been returned to their card.
  refunded?: boolean;
  // Order total in the smallest currency unit (e.g. cents) and ISO 4217 currency
  // code, used to spell out the refunded amount. Only shown when `refunded`.
  amountTotal?: number | null;
  currency?: string | null;
  // Absolute URL to the brand logo (hosted at /logo.png); see BrandHeader.
  logoUrl?: string | null;
};

// --- Theme: mirrors lib/emails/order-confirmation.tsx (gold + serif on warm dark).
const c = {
  bg: "#14110e", // deep warm black
  card: "#1e1a16",
  border: "#35302a",
  gold: "#c8a064",
  text: "#f4ede1",
  muted: "#a89d8b",
  faint: "#7c7263",
};
const serif = "'Fraunces', Georgia, 'Times New Roman', serif";
const sans =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// "Your order has been cancelled" email, sent when the studio cancels an order.
// When the studio also issued a refund, the email confirms the returned amount.
export function OrderCancelledEmail({
  orderRef,
  customerName,
  orderUrl,
  refunded,
  amountTotal,
  currency,
  logoUrl,
}: OrderCancelledProps) {
  const greetingName = firstName(customerName);
  const refundAmount =
    refunded && amountTotal != null
      ? formatMoney(amountTotal, currency ?? null)
      : null;

  return (
    <Html>
      <Head />
      <Preview>Your Tailtelier order has been cancelled</Preview>
      <Body style={body}>
        <Container style={container}>
          <BrandHeader logoUrl={logoUrl} />

          <Heading style={h1}>Your order has been cancelled</Heading>
          <Text style={greeting}>
            {greetingName ? `Hi ${greetingName}, ` : "Hi there, "}
            your order has been cancelled.
          </Text>
          <Text style={meta}>
            Order{" "}
            <span style={{ color: c.text, fontWeight: 600 }}>
              {formatOrderNumber(orderRef)}
            </span>
          </Text>

          {refunded ? (
            <Text style={refund}>
              {refundAmount
                ? `We've refunded ${refundAmount} to your original payment method`
                : "We've refunded your payment to your original payment method"}
              {" "}— it may take a few business days to appear on your statement.
            </Text>
          ) : null}

          {orderUrl && (
            <Text style={link}>
              You can{" "}
              <a href={orderUrl} style={inlineLink}>
                view your order
              </a>{" "}
              any time.
            </Text>
          )}

          <Text style={footer}>
            Questions, or want to place a new order? Just reply to this email —
            we&apos;re happy to help.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderCancelledEmail;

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

const refund: React.CSSProperties = {
  color: c.text,
  fontSize: "15px",
  lineHeight: "22px",
  margin: "16px 0 0",
  textAlign: "center",
};

const link: React.CSSProperties = {
  color: c.muted,
  fontSize: "14px",
  lineHeight: "21px",
  margin: "8px 0 0",
  textAlign: "center",
};

const inlineLink: React.CSSProperties = {
  color: c.gold,
  textDecoration: "underline",
};

const footer: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "20px 0 0",
  textAlign: "center",
};
