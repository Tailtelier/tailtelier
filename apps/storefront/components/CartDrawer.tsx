"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styled from "@emotion/styled";

import { Button, ButtonLink } from "@/components/ui/Button";
import { useCart } from "@/components/hooks/useCart";
import { useCheckout } from "@/lib/trpc/use-checkout";
import { DesignModeOption } from "@/components/DesignModeOption";
import type { Locale as CheckoutLocale } from "@/i18n/routing";

/**
 * Slide-out cart drawer opened from the header cart button (see
 * components/Header.tsx). This is the only cart surface — there is no full
 * /cart page — so it owns the whole flow: review items, adjust quantities,
 * clear, and check out.
 *
 * Design tokens are inlined so this component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bgSoft: "#281a14",
  ink: "#f6efe4",
  inkSoft: "#c9b9a6",
  line: "rgba(230, 217, 195, 0.16)",
  hover: "#3b271d",
  gold: "#ce9e56",
  goldDeep: "#ce9e56",
  card: "#312018",
  danger: "#e07b6b",
  serif: "var(--font-display), Georgia, serif",
  sans: "var(--font-sans), system-ui, sans-serif",
};

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(18, 10, 6, 0.74);
  backdrop-filter: blur(3px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease;

  &[data-open="true"] {
    opacity: 1;
    pointer-events: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Panel = styled.aside`
  position: fixed;
  top: 0;
  right: 0;
  z-index: 61;
  height: 100dvh;
  width: min(420px, 100vw);
  display: flex;
  flex-direction: column;
  background: ${token.bgSoft};
  border-left: 1px solid ${token.line};
  box-shadow: -24px 0 60px -24px rgba(0, 0, 0, 0.85);
  transform: translateX(100%);
  /* Hidden (and out of the tab order) while closed; visibility is delayed so it
     only flips after the slide-out finishes. */
  visibility: hidden;
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), visibility 0s linear 0.28s;

  &[data-open="true"] {
    transform: translateX(0);
    visibility: visible;
    transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &[data-open="true"] {
      transition: none;
    }
  }
`;

const DrawerHead = styled.header`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 22px;
  border-bottom: 1px solid ${token.line};

  h2 {
    font-family: ${token.serif};
    font-size: 1.2rem;
    font-weight: 400;
    margin-right: auto;
  }
`;

const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: none;
  border: 1px solid ${token.line};
  color: ${token.ink};
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: ${token.ink};
    color: ${token.goldDeep};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const Body = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 22px;
`;

const Items = styled.ul`
  list-style: none;
`;

const Item = styled.li`
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 14px;
  align-items: start;
  padding: 18px 0;
  border-bottom: 1px solid ${token.line};
`;

const Thumb = styled.img`
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid ${token.line};
`;

const ThumbFallback = styled.div`
  width: 56px;
  height: 56px;
  border-radius: 8px;
  border: 1px solid ${token.line};
  background: ${token.card};
`;

const ItemMain = styled.div`
  min-width: 0;

  h3 {
    font-size: 1rem;
    font-weight: 600;
  }

  h3 a:hover {
    color: ${token.goldDeep};
  }
`;

const ItemMeta = styled.p`
  font-size: 0.84rem;
  color: ${token.inkSoft};
  margin-top: 2px;
`;

const Qty = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  border: 1px solid ${token.line};
  border-radius: 999px;
  padding: 2px 4px;

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    color: ${token.ink};
    min-width: 28px;
    height: 28px;
    font-family: ${token.sans};
    transition: background 0.15s ease;
  }

  button:hover {
    background: ${token.hover};
  }

  button:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 1px;
  }

  span {
    min-width: 18px;
    text-align: center;
    font-weight: 600;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }
`;

const ItemSide = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
`;

const Price = styled.div`
  font-family: ${token.serif};
  font-weight: 400;
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
`;

const Remove = styled.button`
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  font-size: 0.8rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  text-underline-offset: 3px;
  font-family: ${token.sans};
  transition: color 0.15s ease;

  &:hover {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
    border-radius: 3px;
  }
`;

const Empty = styled.div`
  display: grid;
  gap: 16px;
  justify-items: center;
  text-align: center;
  padding: 56px 12px;

  p {
    color: ${token.inkSoft};
  }
`;

const Foot = styled.footer`
  border-top: 1px solid ${token.line};
  padding: 20px 22px calc(20px + env(safe-area-inset-bottom));
`;

const DesignChoice = styled.div`
  margin-bottom: 18px;
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 14px;

  span:first-of-type {
    color: ${token.inkSoft};
    font-size: 0.95rem;
  }

  strong {
    font-family: ${token.serif};
    font-size: 1.2rem;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }
`;

const CheckoutButton = styled(Button)`
  width: 100%;
`;

const ClearButton = styled.button`
  display: block;
  width: 100%;
  margin-top: 12px;
  background: none;
  border: 0;
  cursor: pointer;
  text-align: center;
  font-size: 0.85rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  text-underline-offset: 3px;
  font-family: ${token.sans};
  transition: color 0.15s ease;

  &:hover {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
    border-radius: 3px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ErrorText = styled.p`
  margin-top: 12px;
  font-size: 0.85rem;
  color: ${token.danger};
  text-align: center;
`;

export function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("cartDrawer");
  const locale = useLocale();
  const { items, subtotal, count, setQty, removeItem, clear, designMode } =
    useCart();
  const { checkout, loading, error } = useCheckout();
  const [mounted, setMounted] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Portal target is only available in the browser; flip on after mount.
  useEffect(() => setMounted(true), []);

  // Close on Escape, lock background scroll, and manage focus while open.
  useEffect(() => {
    if (!open) return;
    const prevFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (prevFocused?.isConnected) prevFocused.focus();
    };
  }, [open, onClose]);

  async function handleCheckout() {
    const url = await checkout({
      items: items.map((i) => ({
        slug: i.slug,
        metal: i.metal,
        qty: i.qty,
        photo: i.photo,
        photoUrl: i.photoUrl,
      })),
      // Order-level: one choice for the whole cart.
      designMode,
      locale: locale as CheckoutLocale,
    });
    if (url) window.location.href = url; // redirect to Stripe-hosted checkout
  }

  // Render into <body> so the fixed overlay/panel are positioned against the
  // viewport, not the header — whose `backdrop-filter` would otherwise make it
  // the containing block and clip the drawer to the header's height.
  if (!mounted) return null;

  return createPortal(
    <>
      <Overlay data-open={open} onClick={onClose} aria-hidden="true" />
      <Panel
        data-open={open}
        role="dialog"
        aria-modal="true"
        aria-label={t("ariaLabel")}
        aria-hidden={!open}
      >
        <DrawerHead>
          <h2>{count > 0 ? t("titleWithCount", { count }) : t("title")}</h2>
          <IconButton
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("closeCart")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </IconButton>
        </DrawerHead>

        {count === 0 ? (
          <Empty>
            <p>{t("empty")}</p>
            <ButtonLink href="/shop" variant="primary" onClick={onClose}>
              {t("browse")}
            </ButtonLink>
          </Empty>
        ) : (
          <>
            <Body>
              <Items>
                {items.map((item) => (
                  <Item key={item.id}>
                    {item.photoPreview ? (
                      <Thumb
                        src={item.photoPreview}
                        alt={
                          item.photo
                            ? t("uploadedPhotoAlt", { name: item.photo })
                            : t("uploadedPhotoAltFallback")
                        }
                      />
                    ) : (
                      <ThumbFallback aria-hidden="true" />
                    )}
                    <ItemMain>
                      <h3>
                        <Link href={`/shop/${item.slug}`} onClick={onClose}>
                          {item.name}
                        </Link>
                      </h3>
                      <ItemMeta>{item.metal}</ItemMeta>
                      <Qty>
                        <button
                          type="button"
                          aria-label={t("decreaseQuantity")}
                          onClick={() => setQty(item.id, item.qty - 1)}
                        >
                          −
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          aria-label={t("increaseQuantity")}
                          onClick={() => setQty(item.id, item.qty + 1)}
                        >
                          +
                        </button>
                      </Qty>
                    </ItemMain>
                    <ItemSide>
                      <Price>${item.price * item.qty}</Price>
                      <Remove type="button" onClick={() => removeItem(item.id)}>
                        {t("remove")}
                      </Remove>
                    </ItemSide>
                  </Item>
                ))}
              </Items>
            </Body>

            <Foot>
              <DesignChoice>
                <DesignModeOption idPrefix="cart" compact />
              </DesignChoice>
              <SummaryRow>
                <span>{t("subtotal")}</span>
                <strong>${subtotal}</strong>
              </SummaryRow>
              <CheckoutButton
                variant="primary"
                size="lg"
                onClick={handleCheckout}
                disabled={loading}
              >
                {loading ? t("redirecting") : t("checkout")}
              </CheckoutButton>
              {error && <ErrorText role="alert">{error}</ErrorText>}
              <ClearButton type="button" onClick={clear} disabled={loading}>
                {t("clearCart")}
              </ClearButton>
            </Foot>
          </>
        )}
      </Panel>
    </>,
    document.body
  );
}
