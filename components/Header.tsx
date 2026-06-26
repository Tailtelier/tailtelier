"use client";

import { useState } from "react";
import Link from "next/link";
import styled from "@emotion/styled";

import { Logo } from "./Logo";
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
  gold: "#b08d57",
  goldDeep: "#8a6d3f",
  card: "#ffffff",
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

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/#process", label: "How It Works" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#about", label: "About" },
  { href: "/#faq", label: "FAQ" },
  { href: "/orders", label: "Manage order" },
];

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
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: ${token.ink};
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

const CartLink = styled(Link)`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  color: ${token.ink};
  border: 1px solid ${token.line};
  background: ${token.card};
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: ${token.ink};
    color: ${token.goldDeep};
  }
`;

const CartBadge = styled.span`
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  background: ${token.gold};
  color: #1d1914;
  font-size: 0.7rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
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
  }
`;

export function Header() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  return (
    <HeaderRoot id="top">
      <Nav>
        <Brand href="/" aria-label="Tailtelier home">
          <Logo height={44} />
        </Brand>
        <NavLinks data-open={open}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            </li>
          ))}
        </NavLinks>
        <Cta href="/shop">Create Yours</Cta>
        <CartLink href="/cart" aria-label={`Cart, ${count} items`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3 4h2l2.4 12.2a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L21 8H6"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="9.5" cy="20" r="1.4" fill="currentColor" />
            <circle cx="17.5" cy="20" r="1.4" fill="currentColor" />
          </svg>
          {count > 0 && <CartBadge>{count}</CartBadge>}
        </CartLink>
        <NavToggle
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </NavToggle>
      </Nav>
    </HeaderRoot>
  );
}
