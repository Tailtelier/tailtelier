"use client";

import { useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { CartDrawer } from "./CartDrawer";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { useCart } from "@/components/hooks/useCart";
import { ArrowRightIcon, BagIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

const NAV_LINKS = [
  { href: "/shop", key: "shop" },
  { href: "/#proofing", key: "howItWorks" },
  { href: "/orders", key: "manageOrder" },
] as const;

const MOBILE_EXTRA_LINKS = [
  { href: "/#about", key: "about" },
  { href: "/#faq", key: "faq" },
] as const;

const collapseMq = "@media (max-width: 860px)";

const HeaderRoot = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(35, 22, 16, 0.94);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid ${salon.lineStrong};
`;

const Nav = styled.nav`
  width: 100%;
  padding: 0 clamp(24px, 4.9vw, 66px);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  height: 56px;

  ${collapseMq} {
    display: flex;
    justify-content: space-between;
    padding: 0 16px;
  }
`;

const Brand = styled(Link)`
  justify-self: start;
  display: inline-flex;
  align-items: baseline;
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.72rem;
  line-height: 1;
  letter-spacing: -0.01em;
  color: #f2e5d3;
  border-radius: 4px;
  transition: color 0.15s ease;

  &:hover {
    color: ${salon.accent};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
  }

  ${collapseMq} {
    font-size: 1.45rem;
  }
`;

const DesktopNav = styled.ul`
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;

  a {
    position: relative;
    font-family: ${salon.sans};
    font-size: 0.86rem;
    font-weight: 400;
    letter-spacing: 0.015em;
    color: ${salon.inkSoft};
    white-space: nowrap;
    border-radius: 4px;
    transition: color 0.15s ease;
  }

  a:hover,
  a[aria-current="page"] {
    color: #f2e5d3;
  }

  a[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -18px;
    height: 1px;
    background: ${salon.accent};
  }

  a:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
  }

  ${collapseMq} {
    display: none;
  }
`;

const Utils = styled.div`
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 18px;

  ${collapseMq} {
    gap: 8px;
  }
`;

const DesktopLocale = styled.div`
  display: inline-flex;

  ${collapseMq} {
    display: none;
  }
`;

const BagButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: none;
  border: 0;
  color: #f2e5d3;
  font-family: ${salon.sans};
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;

  &:hover {
    color: ${salon.accent};
    background: rgba(230, 217, 195, 0.08);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const BagCount = styled.span`
  font-family: ${salon.mono};
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: ${salon.inkSoft};
`;

const MenuToggle = styled.button`
  display: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  background: none;
  border: 1px solid ${salon.line};
  border-radius: 6px;
  color: ${salon.ink};
  cursor: pointer;

  &:hover {
    border-color: ${salon.lineStrong};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  ${collapseMq} {
    display: inline-flex;
  }
`;

const MobileMenu = styled("div", {
  shouldForwardProp: (prop) => prop !== "$open",
})<{ $open: boolean }>`
  display: none;

  ${collapseMq} {
    display: ${(p) => (p.$open ? "block" : "none")};
    border-top: 1px solid ${salon.line};
    background: ${salon.bgElevated};
    padding: 16px 20px 24px;
  }
`;

const MobileList = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 18px;

  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px solid ${salon.line};
    font-family: ${salon.serif};
    font-size: 1.15rem;
    color: ${salon.ink};
  }

  a:hover {
    color: ${salon.accent};
  }
`;

const MobileFoot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 4px;
`;

export function Header() {
  const t = useTranslations("header");
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { count } = useCart();
  const prevCount = useRef<number | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (prevCount.current !== null && count > prevCount.current) {
      setCartOpen(true);
    }
    prevCount.current = count;
  }, [count]);

  const isCurrent = (href: string) => {
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <HeaderRoot id="top">
        <Nav aria-label="Main navigation">
          <MenuToggle
            type="button"
            aria-label={t("toggleMenu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {menuOpen ? (
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </MenuToggle>

          <Brand href="/" aria-label={t("homeAriaLabel")}>
            Tailtelier
          </Brand>

          <DesktopNav>
            {NAV_LINKS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                >
                  {t(`nav.${item.key}`)}
                </Link>
              </li>
            ))}
          </DesktopNav>

          <Utils>
            <DesktopLocale>
              <LocaleSwitcher />
            </DesktopLocale>
            <BagButton
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t("cartAriaLabel", { count })}
            >
              <BagIcon size={15} />
              <span>{t("bag")}</span>
              <BagCount>[{count}]</BagCount>
            </BagButton>
          </Utils>
        </Nav>

        <MobileMenu $open={menuOpen}>
          <MobileList>
            {[...NAV_LINKS, ...MOBILE_EXTRA_LINKS].map((item) => (
              <li key={item.key}>
                <Link href={item.href} onClick={() => setMenuOpen(false)}>
                  <span>{t(`nav.${item.key}`)}</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </li>
            ))}
          </MobileList>
          <MobileFoot>
            <LocaleSwitcher align="left" portal />
          </MobileFoot>
        </MobileMenu>
      </HeaderRoot>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
