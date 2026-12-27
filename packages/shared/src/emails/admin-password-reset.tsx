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
import { BrandHeader, firstName } from "./order-confirmation";

export type AdminPasswordResetProps = {
  recipientName?: string | null;
  // Single-use Better Auth password reset URL.
  resetUrl: string;
  // Lifetime of the reset token in minutes (defaults to 30).
  expiresInMinutes?: number;
  // Absolute URL to the brand logo (hosted at /logo.png); see BrandHeader.
  logoUrl?: string | null;
};

// --- Theme: mirrors order-confirmation.tsx (gold + serif on warm dark).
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

// Password reset email sent to allowlisted Tailtelier Studio Admin accounts
// when a reset is requested from the admin sign-in page.
export function AdminPasswordResetEmail({
  recipientName,
  resetUrl,
  expiresInMinutes = 30,
  logoUrl,
}: AdminPasswordResetProps) {
  const greetingName = firstName(recipientName);

  return (
    <Html>
      <Head />
      <Preview>Reset your Tailtelier Studio Admin password</Preview>
      <Body style={body}>
        <Container style={container}>
          <BrandHeader logoUrl={logoUrl} />

          <Heading style={h1}>Reset your password</Heading>
          <Text style={greeting}>
            {`${greetingName ? `Hi ${greetingName}, ` : "Hi there, "}we received a request to reset the password for your Tailtelier Studio Admin account.`}
          </Text>

          <Section style={{ textAlign: "center", padding: "20px 0 10px" }}>
            <Button href={resetUrl} style={button}>
              Reset password
            </Button>
          </Section>

          <Text style={meta}>
            {`This single-use link expires in ${expiresInMinutes} minutes. Setting a new password will sign out all existing admin sessions.`}
          </Text>

          <Text style={footer}>
            If you didn&apos;t request a password reset, you can safely ignore
            this email — your password and MFA settings will remain unchanged.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default AdminPasswordResetEmail;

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
  margin: "20px 0 8px",
  textAlign: "center",
};

const greeting: React.CSSProperties = {
  color: c.muted,
  fontSize: "15px",
  lineHeight: "22px",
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

const meta: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "12px 0 0",
  textAlign: "center",
};

const footer: React.CSSProperties = {
  color: c.faint,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "18px 0 0",
  textAlign: "center",
};
