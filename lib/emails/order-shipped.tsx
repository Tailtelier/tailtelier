import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { BrandHeader, firstName } from "@/lib/emails/order-confirmation";

export type OrderShippedProps = {
  // Stripe session id, shown as a human-facing order reference.
  orderRef: string;
  customerName?: string | null;
  // Public URL to view the order (the /orders/[id] page). When omitted the
  // "View your order" CTA is hidden.
  orderUrl?: string | null;
  // Carrier tracking link. When present a prominent "Track your shipment" CTA is
  // shown; otherwise the email simply tells the customer their order is on its way.
  trackingUrl?: string | null;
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
  buttonBg: "#f4ede1",
  buttonText: "#14110e",
};
const serif = "'Fraunces', Georgia, 'Times New Roman', serif";
const sans =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// "Your order has shipped" email, sent when the studio moves an order to the
// shipped status.
export function OrderShippedEmail({
  orderRef,
  customerName,
  orderUrl,
  trackingUrl,
  logoUrl,
}: OrderShippedProps) {
  const greetingName = firstName(customerName);

  return (
    <Html>
      <Head />
      <Preview>Your Tailtelier order is on its way ✦</Preview>
      <Body style={body}>
        <Container style={container}>
          <BrandHeader logoUrl={logoUrl} />

          <Heading style={h1}>Your order has shipped</Heading>
          <Text style={greeting}>
            {greetingName ? `Hi ${greetingName}, ` : "Hi there, "}
            your order is on its way.
          </Text>
          <Text style={meta}>
            Order <span style={{ color: c.text, fontWeight: 600 }}>{orderRef}</span>
          </Text>

          {trackingUrl && (
            <Section style={{ textAlign: "center", padding: "16px 0 8px" }}>
              <Button href={trackingUrl} style={button}>
                Track your shipment
              </Button>
            </Section>
          )}

          {orderUrl && (
            <Text style={link}>
              You can also{" "}
              <a href={orderUrl} style={inlineLink}>
                view your order
              </a>{" "}
              any time.
            </Text>
          )}

          <Text style={footer}>
            Questions? Just reply to this email — we&apos;re happy to help.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderShippedEmail;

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
