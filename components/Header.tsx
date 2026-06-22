"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "./Logo";
import { useCart } from "./CartContext";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/#process", label: "How It Works" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#about", label: "About" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  return (
    <header className="header" id="top">
      <nav className="nav container">
        <Link href="/" className="brand" aria-label="Tailtelier home">
          <Logo />
          <span className="brand-name">Tailtelier</span>
        </Link>
        <ul className={`nav-links${open ? " open" : ""}`}>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/shop" className="btn btn-primary nav-cta">
          Create Yours
        </Link>
        <Link href="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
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
          {count > 0 && <span className="cart-badge">{count}</span>}
        </Link>
        <button
          className="nav-toggle"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>
    </header>
  );
}
