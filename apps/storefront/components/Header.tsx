"use client";

import { useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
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
  hover: "#f4efe6",
  gold: "#b08d57",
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

// Nav targets paired with their translation key under `header.nav`. Labels are
// resolved at render time so they follow the active locale.
const NAV_LINKS = [
  { href: "/shop", key: "shop" },
  { href: "/#process", key: "howItWorks" },
  { href: "/#reviews", key: "reviews" },
  { href: "/#about", key: "about" },
  { href: "/#faq", key: "faq" },
  { href: "/orders", key: "manageOrder" },
] as const;

// The mobile menu leads with the shop as a prominent pill (mirroring
// silvercut.com's "Best Sellers"/"Collections" pills); the rest of the nav
// follows as a flat list. `shop` is pulled out here so it isn't repeated.
const SHOP_LINK = NAV_LINKS[0];
const MOBILE_NAV_LINKS = NAV_LINKS.slice(1);

const HeaderRoot = styled.header<{ $bp: number; $hidden: boolean }>`
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(247, 243, 236, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};

  /* Hide-on-scroll-down / reveal-on-scroll-up, matching silvercut.com's
     header (transition-transform, translate-y-full when hidden). The header
     stays sticky at the top so the transform slides it just out of view and
     back. */
  transform: translateY(${(p) => (p.$hidden ? "-100%" : "0")});
  transition: transform 0.3s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    transform: none;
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

const Brand = styled(Link, {
  shouldForwardProp: (prop) => prop !== "$bp",
})<{ $bp: number }>`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${token.ink};
  border-radius: 6px;

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 4px;
  }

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

// The inline desktop nav (logo → links → switcher → cart). Hidden entirely once
// the bar collapses; the mobile menu below takes over.
const DesktopNav = styled.ul<{ $bp: number }>`
  list-style: none;
  display: flex;
  gap: 22px;
  margin-left: auto;

  a {
    position: relative;
    font-size: 0.92rem;
    font-weight: 500;
    color: ${token.inkSoft};
    white-space: nowrap;
    border-radius: 4px;
    transition: color 0.15s;
  }

  a:hover,
  a[aria-current="page"] {
    color: ${token.ink};
  }

  a[aria-current="page"] {
    font-weight: 600;
  }

  a[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -6px;
    height: 1.5px;
    border-radius: 999px;
    background: ${token.gold};
  }

  a:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 4px;
  }

  ${collapseMq} {
    display: none;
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
  border-radius: 999px;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  color: ${token.inkSoft};
  transition: color 0.15s;

  &:hover {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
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
  font-variant-numeric: tabular-nums;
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

const NavToggle = styled.button<{ $bp: number }>`
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  padding: 6px;
  margin-left: auto;

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  span {
    display: block;
    width: 24px;
    height: 2px;
    background: ${token.ink};
    border-radius: 2px;
    /* Animate position, rotation and opacity together so the three bars fold
       into an X (and unfold back to a hamburger) on toggle. */
    transition: transform 0.25s ease, opacity 0.2s ease;
  }

  /* Open state: top bar rotates down to the centre, bottom bar rotates up to
     meet it, middle bar fades out — the classic hamburger → X morph. */
  &[data-open="true"] span:nth-of-type(1) {
    transform: translateY(7px) rotate(45deg);
  }
  &[data-open="true"] span:nth-of-type(2) {
    opacity: 0;
  }
  &[data-open="true"] span:nth-of-type(3) {
    transform: translateY(-7px) rotate(-45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition: none;
    }
  }

  ${collapseMq} {
    display: flex;
    order: -1;
    margin-left: 0;
  }
`;

// The collapsing mobile panel. It only exists below the breakpoint and expands
// downward from the bar. The height animation uses the grid-template-rows
// 0fr → 1fr technique — the pure-CSS equivalent of Framer Motion's
// `height: 0 → auto` that silvercut.com animates — so it opens/closes smoothly
// without measuring content height in JS.
const MobileMenu = styled.div<{ $bp: number }>`
  display: none;

  ${collapseMq} {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    background: ${token.bgSoft};
    border-bottom: 1px solid ${token.line};
    transition: grid-template-rows 0.32s ease, opacity 0.28s ease,
      visibility 0.32s;

    &[data-open="true"] {
      grid-template-rows: 1fr;
      opacity: 1;
      visibility: visible;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.15s ease, visibility 0.15s;
  }
`;

// Clips the panel while the row collapses. `min-height: 0` lets the grid row
// shrink below the content's intrinsic height; the inner padding lives on the
// content so it collapses with it.
const MobileMenuClip = styled.div`
  overflow: hidden;
  min-height: 0;
`;

const MobileMenuBody = styled.div`
  max-height: calc(100vh - 72px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 20px 24px 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

// Fade + rise applied to each menu row; a per-row delay (set inline) staggers
// them in as the panel opens, echoing silvercut's motion list.
const MobileItem = styled.div<{ $i: number }>`
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.3s ease, transform 0.3s ease;

  [data-open="true"] & {
    opacity: 1;
    transform: none;
    transition-delay: ${(p) => 80 + p.$i * 45}ms;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    [data-open="true"] & {
      transition-delay: 0ms;
    }
  }
`;

// Prominent lead action — a rounded "pill" link to the shop with a trailing
// arrow, matching silvercut.com's "Best Sellers"/"Collections" pill treatment.
const MobilePill = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border: 1px solid ${token.line};
  border-radius: 999px;
  font-size: 0.95rem;
  font-weight: 600;
  color: ${token.ink};
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover {
    background: ${token.hover};
    border-color: ${token.ink};
  }

  &[aria-current="page"] {
    background: ${token.hover};
    border-color: ${token.gold};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  svg {
    transition: transform 0.15s ease;
  }

  &:hover svg {
    transform: translateX(2px);
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
    &:hover svg {
      transform: none;
    }
  }
`;

const MobileNavList = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;

  a {
    display: block;
    padding: 11px 0;
    font-size: 1.05rem;
    font-weight: 500;
    color: ${token.inkSoft};
    border-radius: 4px;
    transition: color 0.15s ease;
  }

  a:hover,
  a[aria-current="page"] {
    color: ${token.ink};
  }

  a[aria-current="page"] {
    font-weight: 600;
  }

  a:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const MobileFooter = styled.div`
  padding-top: 16px;
  border-top: 1px solid ${token.line};
`;

// Trailing arrow used inside the shop pill.
function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Header() {
  const t = useTranslations("header");
  const locale = useLocale();
  const pathname = usePathname();
  const { collapseAt, maxw } = LOCALE_LAYOUT[locale] ?? DEFAULT_LAYOUT;
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { count, drawerOpen, openDrawer, closeDrawer } = useCart();

  const closeMenu = () => setOpen(false);
  const isActiveLink = (href: string) =>
    !href.startsWith("/#") &&
    (pathname === href || pathname.startsWith(`${href}/`));

  // Hide the header when scrolling down and reveal it when scrolling up, the
  // way silvercut.com's header behaves. Skipped while the menu is open (so it
  // never slides the open panel out from under the user) and near the very top.
  const lastScroll = useRef(0);
  useEffect(() => {
    if (open) {
      setHidden(false);
      return;
    }
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 60 || y < lastScroll.current) {
        setHidden(false);
      } else if (y > lastScroll.current) {
        setHidden(true);
      }
      lastScroll.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  // Close the menu on Escape for keyboard users.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <HeaderRoot id="top" $bp={collapseAt} $hidden={hidden}>
      <Nav $bp={collapseAt} $maxw={maxw}>
        <Brand href="/" aria-label={t("homeAriaLabel")} $bp={collapseAt}>
          <Logo height={44} />
        </Brand>
        <DesktopNav $bp={collapseAt}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActiveLink(link.href) ? "page" : undefined}
              >
                {t(`nav.${link.key}`)}
              </Link>
            </li>
          ))}
        </DesktopNav>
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
          type="button"
          aria-label={t("toggleMenu")}
          aria-expanded={open}
          aria-controls="mobile-menu"
          data-open={open}
          onClick={() => setOpen((v) => !v)}
          $bp={collapseAt}
        >
          <span />
          <span />
          <span />
        </NavToggle>
      </Nav>

      <MobileMenu id="mobile-menu" data-open={open} $bp={collapseAt}>
        <MobileMenuClip>
          <MobileMenuBody>
            <MobileItem $i={0}>
              <MobilePill
                href={SHOP_LINK.href}
                aria-current={isActiveLink(SHOP_LINK.href) ? "page" : undefined}
                onClick={closeMenu}
              >
                {t(`nav.${SHOP_LINK.key}`)}
                <ArrowIcon />
              </MobilePill>
            </MobileItem>
            <MobileItem $i={1}>
              <MobileNavList>
                {MOBILE_NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isActiveLink(link.href) ? "page" : undefined}
                      onClick={closeMenu}
                    >
                      {t(`nav.${link.key}`)}
                    </Link>
                  </li>
                ))}
              </MobileNavList>
            </MobileItem>
            <MobileItem $i={2}>
              <MobileFooter>
                {/* Portaled so the dropdown floats over the menu instead of
                    being clipped by the panel's overflow containers. */}
                <LocaleSwitcher align="left" portal />
              </MobileFooter>
            </MobileItem>
          </MobileMenuBody>
        </MobileMenuClip>
      </MobileMenu>

      <CartDrawer open={drawerOpen} onClose={closeDrawer} />
    </HeaderRoot>
  );
}
