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
import {
  BrandHeader,
  firstName,
  formatOrderNumber,
} from "@/lib/emails/order-confirmation";

export type OrderInProductionProps = {
  // The order's identifier, shown as a human-friendly order number (same
  // formatting as the confirmation email).
  orderRef: string;
  customerName?: string | null;
  // Public URL to view the order (the /orders/[id] page). When omitted the
  // "View your order" CTA is hidden.
  orderUrl?: string | null;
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

// "We've started crafting your piece" email, sent when the studio moves an
// order into the in_production status.
export function OrderInProductionEmail({
  orderRef,
  customerName,
  orderUrl,
  logoUrl,
}: OrderInProductionProps) {
  const greetingName = firstName(customerName);

  return (
    <Html>
      <Head />
      <Preview>We&apos;ve started crafting your Tailtelier piece ✦</Preview>
      <Body style={body}>
        <Container style={container}>
          <BrandHeader logoUrl={logoUrl} />

          <Heading style={h1}>We&apos;re crafting your piece</Heading>
          <Text style={greeting}>
            {greetingName ? `Hi ${greetingName}, ` : "Hi there, "}
            your order is now in production — our studio has started handcrafting
            your keepsake.
          </Text>
          <Text style={meta}>
            Order{" "}
            <span style={{ color: c.text, fontWeight: 600 }}>
              {formatOrderNumber(orderRef)}
            </span>
          </Text>

          {orderUrl && (
            <Section style={{ textAlign: "center", padding: "16px 0 8px" }}>
              <Button href={orderUrl} style={button}>
                View your order
              </Button>
            </Section>
          )}

          <Text style={footer}>
            We&apos;ll let you know the moment it ships. Questions? Just reply to
            this email — we&apos;re happy to help.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default OrderInProductionEmail;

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

const footer: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "20px 0 0",
  textAlign: "center",
};
