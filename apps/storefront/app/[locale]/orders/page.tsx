"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styled from "@emotion/styled";
import { OrderAccessForm } from "@/components/OrderAccessForm";
import { Section } from "@/components/ui/Section";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

/**
 * Design tokens, inlined so this page's local typography matches the rest of
 * the storefront without relying on globals.css custom properties.
 */
const token = {
  ink: "#2b2620",
  inkSoft: "#6b6256",
  serif: "var(--font-fraunces), Georgia, serif",
};

// "Find your order" page. The lookup itself (order reference + email) lives in
// OrderAccessForm, which verifies both server-side and redirects to the order on
// a match. This page is just the surrounding marketing layout.
export default function ManageOrderPage() {
  const t = useTranslations();

  return (
    <main>
      <Section>
        <div className="container">
          <Breadcrumb aria-label={t("orders.breadcrumbAriaLabel")}>
            <Link href="/">{t("common.home")}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{t("orders.breadcrumbManage")}</span>
          </Breadcrumb>

          <Header>
            <Title>{t("orders.manageTitle")}</Title>
            <Lead>{t("orders.manageLead")}</Lead>
          </Header>

          <OrderAccessForm />
        </div>
      </Section>
    </main>
  );
}

const Header = styled.header`
  margin: 0 0 32px;
`;

const Title = styled.h1`
  font-family: ${token.serif};
  font-weight: 600;
  font-size: clamp(2rem, 3.6vw, 2.75rem);
  letter-spacing: -0.01em;
  color: ${token.ink};
`;

const Lead = styled.p`
  color: ${token.inkSoft};
  font-size: 0.98rem;
  margin-top: 10px;
  max-width: 480px;
`;
