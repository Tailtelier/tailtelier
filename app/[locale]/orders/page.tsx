"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import styled from "@emotion/styled";
import { normalizeOrderNumber } from "@/lib/orders/order-number";

/**
 * Design tokens, inlined so this page is fully self-contained and does not
 * depend on the `:root` custom properties declared in globals.css — matching
 * the approach used by Header.tsx and Footer.tsx. The font stacks reference the
 * next/font CSS variables set on the <html> element by app/layout.tsx.
 */
const token = {
  bg: "#f7f3ec",
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  gold: "#b08d57",
  goldDeep: "#8a6d3f",
  card: "#ffffff",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  radius: "18px",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The order reference doubles as the customer's unguessable access token, so
// "managing" an order is just navigating to /orders/<ref>. We accept the short
// order number (in any reasonable form — see normalizeOrderNumber) and, for
// older confirmation emails, a bare UUID or a pasted order URL/path containing
// one. Returns the canonical value to route to, or null if it's neither.
function extractOrderRef(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // The current scheme: a short order number, however the customer typed it.
  const orderNumber = normalizeOrderNumber(trimmed);
  if (orderNumber) return orderNumber;
  // Legacy: a bare UUID, or one pulled from a pasted .../orders/<uuid> URL.
  const candidate = trimmed.split(/[/\s?#]/).filter(Boolean).pop() ?? trimmed;
  return UUID_RE.test(candidate) ? candidate.toLowerCase() : null;
}

export default function ManageOrderPage() {
  const t = useTranslations();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ref = extractOrderRef(value);
    if (!ref) {
      setError(t("Orders.invalidOrderId"));
      return;
    }
    setError(null);
    router.push(`/orders/${ref}`);
  }

  return (
    <Main>
      <Section>
        <Container>
          <Crumbs aria-label={t("Orders.breadcrumbAriaLabel")}>
            <Link href="/shop">{t("Common.shop")}</Link>
            <span aria-hidden="true">/</span>
            <span>{t("Orders.breadcrumbManage")}</span>
          </Crumbs>

          <Header>
            <Eyebrow>{t("Orders.manageEyebrow")}</Eyebrow>
            <Title>{t("Orders.manageTitle")}</Title>
            <Lead>{t("Orders.manageLead")}</Lead>
          </Header>

          <Form onSubmit={handleSubmit} noValidate>
            <Label htmlFor="order-id">{t("Orders.orderIdLabel")}</Label>
            <Input
              id="order-id"
              name="order-id"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder={t("Orders.orderIdPlaceholder")}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "order-id-error" : "order-id-hint"}
            />
            <Hint id="order-id-hint">{t("Orders.orderIdHint")}</Hint>
            {error && (
              <ErrorText id="order-id-error" role="alert">
                {error}
              </ErrorText>
            )}
            <Submit type="submit">{t("Orders.viewMyOrder")}</Submit>
          </Form>
        </Container>
      </Section>
    </Main>
  );
}

const mobile = "@media (max-width: 640px)";

const Main = styled.main`
  color: ${token.ink};
`;

const Section = styled.section`
  padding: 92px 0;

  ${mobile} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Crumbs = styled.nav`
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 0.85rem;
  color: ${token.inkSoft};
  margin-bottom: 28px;

  a {
    color: ${token.inkSoft};
    transition: color 0.15s;
  }

  a:hover {
    color: ${token.goldDeep};
  }

  span[aria-hidden] {
    color: ${token.line};
  }
`;

const Header = styled.header`
  margin: 12px 0 32px;
`;

const Eyebrow = styled.p`
  font-family: ${token.sans};
  font-size: 0.78rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: ${token.goldDeep};
  margin-bottom: 12px;
`;

const Title = styled.h1`
  font-family: ${token.serif};
  font-weight: 700;
  font-size: clamp(2rem, 3.6vw, 2.6rem);
  letter-spacing: -0.02em;
`;

const Lead = styled.p`
  color: ${token.inkSoft};
  font-size: 0.95rem;
  margin-top: 10px;
  max-width: 460px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 480px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 24px;
  box-shadow: ${token.shadowSm};
`;

const Label = styled.label`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  color: ${token.inkSoft};
`;

const Input = styled.input`
  padding: 12px 14px;
  border: 1px solid ${token.line};
  border-radius: 12px;
  font-family: ${token.sans};
  font-size: 0.95rem;
  background: ${token.bgSoft};
  color: ${token.ink};

  &:focus {
    outline: none;
    border-color: ${token.gold};
  }
`;

const Hint = styled.p`
  color: ${token.inkSoft};
  font-size: 0.82rem;
`;

const ErrorText = styled.p`
  color: #b3392f;
  font-size: 0.88rem;
`;

const Submit = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  margin-top: 6px;
  font-family: ${token.sans};
  font-weight: 600;
  font-size: 0.95rem;
  padding: 13px 26px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  background: ${token.ink};
  color: ${token.bgSoft};
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    background: #1d1914;
    box-shadow: ${token.shadowSm};
  }
`;
