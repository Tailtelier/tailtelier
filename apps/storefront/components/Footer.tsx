"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

// Column titles and link labels resolve from the `footer` namespace at render
// time. `href` values starting with `mailto:` or `#` render as plain anchors;
// internal paths use the locale-aware <Link>. Home-page sections are linked as
// `/#section` (not bare `#section`) so they still work from other pages like
// /shop/keychains, matching the header nav.
const COLUMNS = [
  {
    titleKey: "shop",
    links: [
      { labelKey: "collarTags", href: "/shop/collar-tags" },
      { labelKey: "keychains", href: "/shop/keychains" },
      { labelKey: "necklaces", href: "/shop/necklaces" },
      { labelKey: "bracelets", href: "/shop/bracelets" },
    ],
  },
  {
    titleKey: "company",
    links: [
      { labelKey: "about", href: "/#about" },
      { labelKey: "reviews", href: "/#reviews" },
      { labelKey: "faq", href: "/#faq" },
    ],
  },
  {
    titleKey: "support",
    links: [
      { labelKey: "email", href: "mailto:hello@tailtelier.com" },
      { labelKey: "shippingReturns", href: "/terms#shipping" },
      { labelKey: "manageOrder", href: "/orders" },
      { labelKey: "contact", href: "mailto:hello@tailtelier.com" },
    ],
  },
] as const;

// Internal paths get the locale-aware <Link>; mailto/hash stay plain anchors.
function FooterLink({ href, children }: { href: string; children: string }) {
  if (href.startsWith("mailto:") || href.startsWith("#")) {
    return <a href={href}>{children}</a>;
  }
  return <Link href={href}>{children}</Link>;
}

const FooterRoot = styled.footer`
  background: ${token.bgSoft};
  border-top: 1px solid ${token.line};
  padding: 64px 0 28px;
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Grid = styled(Container)`
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 40px;

  ${tablet} {
    grid-template-columns: 1fr 1fr;
  }

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 28px;
  }
`;

const Brand = styled.div`
  p {
    color: ${token.inkSoft};
    font-size: 0.92rem;
    margin-top: 16px;
    max-width: 280px;
  }
`;

const BrandLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${token.ink};
  border-radius: 6px;

  &:focus-visible {
    outline: 2px solid #b08d57;
    outline-offset: 4px;
  }
`;

const Column = styled.div`
  h4 {
    font-family: ${token.sans};
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: ${token.inkSoft};
    margin-bottom: 16px;
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  a {
    font-size: 0.92rem;
    color: ${token.ink};
    transition: color 0.15s;
  }

  a:hover {
    color: ${token.goldDeep};
  }
`;

const Bottom = styled(Container)`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 48px;
  padding-top: 24px;
  border-top: 1px solid ${token.line};
  font-size: 0.85rem;
  color: ${token.inkSoft};

  ${mobile} {
    flex-direction: column;
    gap: 12px;
  }
`;

const Legal = styled.div`
  display: flex;
  gap: 20px;

  a {
    transition: color 0.15s ease;
  }

  a:hover {
    color: ${token.goldDeep};
  }
`;

export function Footer() {
  const t = useTranslations("footer");
  return (
    <FooterRoot>
      <Grid>
        <Brand>
          <BrandLink href="#top">
            <Logo height={44} />
          </BrandLink>
          <p>{t("brandDescription")}</p>
        </Brand>
        {COLUMNS.map((col) => (
          <Column key={col.titleKey}>
            <h4>{t(`columns.${col.titleKey}`)}</h4>
            <ul>
              {col.links.map((link) => (
                <li key={link.labelKey}>
                  <FooterLink href={link.href}>
                    {t(`links.${link.labelKey}`)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </Column>
        ))}
      </Grid>
      <Bottom>
        <span>{t("copyright")}</span>
        <Legal>
          <Link href="/privacy">{t("legal.privacy")}</Link>
          <Link href="/terms">{t("legal.terms")}</Link>
        </Legal>
      </Bottom>
    </FooterRoot>
  );
}
