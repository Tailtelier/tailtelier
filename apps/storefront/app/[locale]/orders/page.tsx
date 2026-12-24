"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styled from "@emotion/styled";
import { OrderAccessForm } from "@/components/OrderAccessForm";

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

// "Find your order" page. The lookup itself (order reference + email) lives in
// OrderAccessForm, which verifies both server-side and redirects to the order on
// a match. This page is just the surrounding marketing layout.
export default function ManageOrderPage() {
  const t = useTranslations();

  return (
    <Main>
      <Section>
        <Container>
          <Crumbs aria-label={t("orders.breadcrumbAriaLabel")}>
            <Link href="/shop">{t("common.shop")}</Link>
            <span aria-hidden="true">/</span>
            <span>{t("orders.breadcrumbManage")}</span>
          </Crumbs>

          <Header>
            <Eyebrow>{t("orders.manageEyebrow")}</Eyebrow>
            <Title>{t("orders.manageTitle")}</Title>
            <Lead>{t("orders.manageLead")}</Lead>
          </Header>

          <OrderAccessForm />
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
