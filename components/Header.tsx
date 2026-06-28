"use client";

import { useState, type MouseEvent } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";
import { CartDrawer } from "./CartDrawer";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { useCart } from "@/components/hooks/useCart";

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
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

// Collapse to the hamburger menu before the full nav (logo + 6 links + CTA +
// cart) runs out of horizontal room and overflows the header. ~960px is where
// the desktop layout stops fitting, so anything narrower — phones through
// tablets/md — gets the compact menu instead.
const mobile = "@media (max-width: 960px)";

// Nav targets paired with their translation key under `Header.nav`. Labels are
// resolved at render time so they follow the active locale.
const NAV_LINKS = [
  { href: "/shop", key: "shop" },
  { href: "/#process", key: "howItWorks" },
  { href: "/#reviews", key: "reviews" },
  { href: "/#about", key: "about" },
  { href: "/#faq", key: "faq" },
  { href: "/orders", key: "manageOrder" },
] as const;

const HeaderRoot = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(247, 243, 236, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};

  ${mobile} {
    position: relative;
  }
`;

const Nav = styled.nav`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  gap: 28px;
  height: 72px;

  /*
   * Mobile layout: hamburger (left) — logo (centered) — cart (right). The two
   * flow items (toggle + cart) sit at the edges via space-between, while the
   * logo is absolutely centered, so it stays put regardless of their widths.
   */
  ${mobile} {
    position: relative;
    justify-content: space-between;
    gap: 0;
    padding: 0 16px;
  }
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${token.ink};

  ${mobile} {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);

    /* Trim the wide wordmark a touch so it clears the hamburger/cart on
       narrow phones. Overrides the inline height set by <Logo>. */
    img {
      height: 38px !important;
    }
  }
`;

const NavLinks = styled.ul`
  list-style: none;
  display: flex;
  gap: 28px;
  margin-left: auto;

  a {
    font-size: 0.92rem;
    font-weight: 500;
    color: ${token.inkSoft};
    transition: color 0.15s;
  }

  a:hover {
    color: ${token.ink};
  }

  ${mobile} {
    display: none;

    &[data-open="true"] {
      display: flex;
      flex-direction: column;
      position: absolute;
      top: 72px;
      left: 0;
      right: 0;
      background: ${token.bgSoft};
      border-bottom: 1px solid ${token.line};
      padding: 18px 24px;
      gap: 18px;
    }
  }
`;

const Cta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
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
  margin-left: 4px;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    background: #1d1914;
    box-shadow: ${token.shadowSm};
  }

  ${mobile} {
    display: none;
  }
`;

// Borderless icon button matching silvercut.com: a muted-color glyph that
// darkens to the full ink color on hover (text-muted-foreground →
// hover:text-foreground). The 40px box is a comfortable tap target around the
// 20px icon.
const CartLink = styled(Link)`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  color: ${token.inkSoft};
  transition: color 0.15s;

  &:hover {
    color: ${token.ink};
  }
`;

// Count badge: a small near-black circle with white text pinned to the
// top-right of the icon (bg-primary / text-primary-foreground, 10px).
const CartBadge = styled.span`
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: ${token.ink};
  color: #ffffff;
  font-size: 0.625rem;
  font-weight: 500;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
`;

// The language picker shows in the desktop bar (left of the CTA) and, on
// mobile, inside the collapsed menu instead.
const DesktopSwitcher = styled.div`
  ${mobile} {
    display: none;
  }
`;

const MobileSwitcher = styled.li`
  display: none;

  ${mobile} {
    display: block;
    margin-top: 4px;
  }
`;

const NavToggle = styled.button`
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 6px;
  margin-left: auto;

  span {
    width: 24px;
    height: 2px;
    background: ${token.ink};
    border-radius: 2px;
    transition: 0.25s;
  }

  ${mobile} {
    display: flex;
    order: -1;
    margin-left: 0;
  }
`;

export function Header() {
  const t = useTranslations("Header");
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { count } = useCart();

  // On desktop the cart button opens the quick-look drawer; on mobile we let
  // the link fall through and navigate straight to the full /cart page. The
  // 961px floor mirrors the `mobile` breakpoint (max-width: 960px) above.
  function handleCartClick(e: MouseEvent<HTMLAnchorElement>) {
    if (window.matchMedia("(min-width: 961px)").matches) {
      e.preventDefault();
      setCartOpen(true);
    }
  }

  return (
    <HeaderRoot id="top">
      <Nav>
        <Brand href="/" aria-label={t("homeAriaLabel")}>
          <Logo height={44} />
        </Brand>
        <NavLinks data-open={open}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setOpen(false)}>
                {t(`nav.${link.key}`)}
              </Link>
            </li>
          ))}
          <MobileSwitcher>
            <LocaleSwitcher />
          </MobileSwitcher>
        </NavLinks>
        <DesktopSwitcher>
          <LocaleSwitcher />
        </DesktopSwitcher>
        <Cta href="/shop">{t("cta")}</Cta>
        <CartLink
          href="/cart"
          onClick={handleCartClick}
          aria-label={t("cartAriaLabel", { count })}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 8h12l-1 11.2a1 1 0 0 1-1 .8H8a1 1 0 0 1-1-.8L6 8Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M9 9V6.5a3 3 0 0 1 6 0V9"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
          {count > 0 && <CartBadge>{count > 9 ? "9+" : count}</CartBadge>}
        </CartLink>
        <NavToggle
          aria-label={t("toggleMenu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </NavToggle>
      </Nav>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </HeaderRoot>
  );
}
