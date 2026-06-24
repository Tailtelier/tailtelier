"use client";

import styled from "@emotion/styled";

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

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "Collar Tags", href: "#shop" },
      { label: "Keychains", href: "#shop" },
      { label: "Necklaces", href: "#shop" },
      { label: "Bracelets", href: "#shop" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#about" },
      { label: "Reviews", href: "#reviews" },
      { label: "FAQ", href: "#faq" },
      { label: "Manage Order", href: "/orders" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "hello@tailtelier.com", href: "mailto:hello@tailtelier.com" },
      { label: "Shipping & Returns", href: "#" },
      { label: "Track Order", href: "#" },
      { label: "Contact", href: "#" },
    ],
  },
];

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
`;

const BrandName = styled.span`
  font-family: ${token.serif};
  font-weight: 700;
  font-size: 1.32rem;
  letter-spacing: -0.02em;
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
`;

export function Footer() {
  return (
    <FooterRoot>
      <Grid>
        <Brand>
          <BrandLink href="#top">
            <Logo size={26} />
            <BrandName>Tailtelier</BrandName>
          </BrandLink>
          <p>
            Handcrafted pet keepsakes, engraved in solid metal and made to be
            carried forever.
          </p>
        </Brand>
        {COLUMNS.map((col) => (
          <Column key={col.title}>
            <h4>{col.title}</h4>
            <ul>
              {col.links.map((link) => (
                <li key={link.label}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </Column>
        ))}
      </Grid>
      <Bottom>
        <span>© 2026 Tailtelier. Made by hand, with ❤️ in Los Angeles.</span>
        <Legal>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
        </Legal>
      </Bottom>
    </FooterRoot>
  );
}
