"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { salon } from "./salonTokens";

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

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
      { labelKey: "reviews", href: "/#proofing" },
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

function FooterLink({ href, children }: { href: string; children: string }) {
  if (href.startsWith("mailto:") || href.startsWith("#")) {
    return <a href={href}>{children}</a>;
  }
  return <Link href={href}>{children}</Link>;
}

const FooterRoot = styled.footer`
  background: ${salon.bg};
  border-top: 1px solid ${salon.line};
  padding: 64px 0 32px;
`;

const Container = styled.div`
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px;

  ${mobile} {
    padding: 0 18px;
  }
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
    color: ${salon.inkSoft};
    font-size: 0.9rem;
    line-height: 1.6;
    margin-top: 14px;
    max-width: 300px;
  }
`;

const BrandWordmark = styled.a`
  display: inline-block;
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.8rem;
  line-height: 1;
  color: #f2e5d3;
  letter-spacing: -0.01em;
  transition: color 0.15s ease;

  &:hover {
    color: ${salon.accent};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }
`;

const Column = styled.div`
  h4 {
    font-family: ${salon.mono};
    font-size: 0.72rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: ${salon.inkMuted};
    margin-bottom: 16px;
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  a {
    font-size: 0.9rem;
    color: ${salon.inkSoft};
    border-radius: 3px;
    transition: color 0.15s ease;
  }

  a:hover {
    color: #f2e5d3;
  }

  a:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
  }
`;

const Bottom = styled(Container)`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 48px;
  padding-top: 22px;
  border-top: 1px solid ${salon.line};
  font-family: ${salon.mono};
  font-size: 0.76rem;
  color: ${salon.inkMuted};

  ${mobile} {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
`;

const Legal = styled.div`
  display: flex;
  gap: 20px;

  a {
    color: ${salon.inkSoft};
    border-radius: 3px;
    transition: color 0.15s ease;
  }

  a:hover {
    color: ${salon.accent};
  }

  a:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
  }
`;

export function Footer() {
  const t = useTranslations("footer");
  return (
    <FooterRoot>
      <Grid>
        <Brand>
          <BrandWordmark href="#top">Tailtelier</BrandWordmark>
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
