"use client";

import { useState } from "react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";
import { CartDrawer } from "./CartDrawer";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { useCart } from "@/components/hooks/useCart";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css.
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
};

// The full desktop bar (logo + 6 links + language switcher + cart) collapses to
// the hamburger menu before it runs out of horizontal room; anything narrower
// gets the compact menu (which holds the switcher inside it).
//
// How early the bar collapses depends on the locale: Spanish labels ("Cómo
// funciona", "Preguntas frecuentes", "Gestionar pedido") are far longer than
// English or Chinese, so the inline nav (~1094px) still fits the standard
// 1140px bar but runs out of room sooner — it would overflow between the
// default 1024px breakpoint and ~1094px. Spanish therefore collapses to the
// hamburger a touch earlier; the short locales keep the tight default. Keep
// `collapseAt` >= the locale's measured nav content width and `maxw` >= it too.
type HeaderLayout = { collapseAt: number; maxw: number };

const DEFAULT_LAYOUT: HeaderLayout = { collapseAt: 1024, maxw: 1140 };

const LOCALE_LAYOUT: Record<string, HeaderLayout> = {
  es: { collapseAt: 1120, maxw: 1140 },
};

// Media query (as an Emotion interpolation) for the collapsed/mobile layout at
// the given locale's breakpoint.
const collapseMq = (p: { $bp: number }) => `@media (max-width: ${p.$bp}px)`;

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

const HeaderRoot = styled.header<{ $bp: number }>`
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(247, 243, 236, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};

  ${collapseMq} {
    position: relative;
  }
`;

const Nav = styled.nav<{ $bp: number; $maxw: number }>`
  width: 100%;
  max-width: ${(p) => p.$maxw}px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  gap: 18px;
  height: 72px;

  /*
   * Mobile layout: hamburger (left) — logo (centered) — cart (right). The two
   * flow items (toggle + cart) sit at the edges via space-between, while the
   * logo is absolutely centered, so it stays put regardless of their widths.
   */
  ${collapseMq} {
    position: relative;
    justify-content: space-between;
    gap: 0;
    padding: 0 16px;
  }
`;

const Brand = styled(Link)<{ $bp: number }>`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${token.ink};

  ${collapseMq} {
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

const NavLinks = styled.ul<{ $bp: number }>`
  list-style: none;
  display: flex;
  gap: 22px;
  margin-left: auto;

  a {
    font-size: 0.92rem;
    font-weight: 500;
    color: ${token.inkSoft};
    white-space: nowrap;
    transition: color 0.15s;
  }

  a:hover {
    color: ${token.ink};
  }

  ${collapseMq} {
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

// Borderless icon button matching silvercut.com: a muted-color glyph that
// darkens to the full ink color on hover (text-muted-foreground →
// hover:text-foreground). The 40px box is a comfortable tap target around the
// 20px icon. It opens the cart drawer (the only cart surface — there is no
// full /cart page), so it's a real <button>, not a link.
const CartButton = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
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

// The language picker shows in the desktop bar (left of the cart) and, on
// mobile, inside the collapsed menu instead.
const DesktopSwitcher = styled.div<{ $bp: number }>`
  ${collapseMq} {
    display: none;
  }
`;

const MobileSwitcher = styled.li<{ $bp: number }>`
  display: none;

  ${collapseMq} {
    display: block;
    margin-top: 4px;
  }
`;

const NavToggle = styled.button<{ $bp: number }>`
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

  ${collapseMq} {
    display: flex;
    order: -1;
    margin-left: 0;
  }
`;

export function Header() {
  const t = useTranslations("Header");
  const locale = useLocale();
  const { collapseAt, maxw } = LOCALE_LAYOUT[locale] ?? DEFAULT_LAYOUT;
  const [open, setOpen] = useState(false);
  const { count, drawerOpen, openDrawer, closeDrawer } = useCart();

  return (
    <HeaderRoot id="top" $bp={collapseAt}>
      <Nav $bp={collapseAt} $maxw={maxw}>
        <Brand href="/" aria-label={t("homeAriaLabel")} $bp={collapseAt}>
          <Logo height={44} />
        </Brand>
        <NavLinks data-open={open} $bp={collapseAt}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setOpen(false)}>
                {t(`nav.${link.key}`)}
              </Link>
            </li>
          ))}
          <MobileSwitcher $bp={collapseAt}>
            <LocaleSwitcher align="left" />
          </MobileSwitcher>
        </NavLinks>
        <DesktopSwitcher $bp={collapseAt}>
          <LocaleSwitcher />
        </DesktopSwitcher>
        <CartButton
          type="button"
          onClick={openDrawer}
          aria-label={t("cartAriaLabel", { count })}
          aria-haspopup="dialog"
          aria-expanded={drawerOpen}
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
        </CartButton>
        <NavToggle
          aria-label={t("toggleMenu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          $bp={collapseAt}
        >
          <span />
          <span />
          <span />
        </NavToggle>
      </Nav>
      <CartDrawer open={drawerOpen} onClose={closeDrawer} />
    </HeaderRoot>
  );
}
