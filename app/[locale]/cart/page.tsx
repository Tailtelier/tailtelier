"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styled from "@emotion/styled";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CartEmpty } from "@/components/ui/Cart";
import { useCart } from "@/components/hooks/useCart";
import { useCheckout } from "@/lib/trpc/use-checkout";
import { Section, SectionHead } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

/**
 * Design tokens, inlined so these components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  radiusLg: "28px",
  danger: "#b3261e",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const phone = "@media (max-width: 560px)";

const CartGrid = styled.div`
  display: grid;
  grid-template-columns: 1.6fr 0.9fr;
  gap: 40px;
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const CartItems = styled.ul`
  list-style: none;
  display: grid;
  gap: 0;
`;

const CartItem = styled.li`
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 24px;
  align-items: center;
  padding: 22px 0;
  border-bottom: 1px solid ${token.line};

  &:first-of-type {
    border-top: 1px solid ${token.line};
  }

  /*
   * On phones the fixed-width quantity stepper and price plus the item
   * details exceed the viewport, which forced the page to scroll sideways and
   * made the (full-width) order summary look off-centre. Wrap the row so the
   * details span the top and the stepper/price sit on their own line.
   */
  ${phone} {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
`;

const CartItemMain = styled.div`
  h3 {
    font-size: 1.15rem;
  }

  h3 a:hover {
    color: ${token.goldDeep};
  }

  ${phone} {
    flex: 1 1 100%;
  }
`;

const CartItemMeta = styled.p`
  font-size: 0.88rem;
  color: ${token.inkSoft};
  margin-top: 4px;
`;

// Row holding the uploaded photo's thumbnail and its file name.
const CartItemPhotoRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
`;

// Thumbnail of the customer's uploaded pet photo.
const CartItemThumb = styled.img`
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid ${token.line};
`;

const CartItemPhoto = styled.p`
  font-size: 0.8rem;
  color: ${token.inkSoft};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CartRemove = styled.button`
  background: none;
  border: 0;
  padding: 0;
  margin-top: 10px;
  cursor: pointer;
  font-size: 0.82rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  font-family: ${token.sans};

  &:hover {
    color: ${token.ink};
  }
`;

const CartQty = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 14px;
  border: 1px solid ${token.line};
  border-radius: 999px;
  padding: 6px 14px;

  button {
    background: none;
    border: 0;
    cursor: pointer;
    font-size: 1.1rem;
    line-height: 1;
    color: ${token.ink};
    width: 18px;
    font-family: ${token.sans};
  }

  span {
    min-width: 16px;
    text-align: center;
    font-weight: 600;
  }
`;

const CartItemPrice = styled.div`
  font-family: ${token.serif};
  font-weight: 600;
  font-size: 1.1rem;
  min-width: 64px;
  text-align: right;

  ${phone} {
    margin-left: auto;
  }
`;

const CartSummary = styled.aside`
  position: sticky;
  top: 96px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusLg};
  padding: 28px;

  h3 {
    font-size: 1.25rem;
    margin-bottom: 18px;
  }

  ${tablet} {
    position: static;
  }
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  font-size: 0.95rem;
  color: ${token.inkSoft};
`;

const SummaryTotal = styled(SummaryRow)`
  border-top: 1px solid ${token.line};
  margin-top: 8px;
  padding-top: 16px;
  color: ${token.ink};
  font-family: ${token.serif};
  font-size: 1.2rem;
  font-weight: 600;
`;

const CartCheckout = styled(Button)`
  width: 100%;
  margin-top: 18px;
`;

const CartClear = styled.button`
  width: 100%;
  background: none;
  border: 0;
  margin-top: 12px;
  cursor: pointer;
  font-size: 0.82rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  font-family: ${token.sans};

  &:hover {
    color: ${token.ink};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const CartError = styled.p`
  margin-top: 12px;
  font-size: 0.85rem;
  color: ${token.danger};
  text-align: center;
`;

export default function CartPage() {
  const t = useTranslations("Cart");
  const tCommon = useTranslations("Common");
  const { items, subtotal, count, setQty, removeItem, clear } = useCart();
  const { checkout, loading, error } = useCheckout();

  async function handleCheckout() {
    const url = await checkout({
      items: items.map((i) => ({
        slug: i.slug,
        metal: i.metal,
        qty: i.qty,
        photo: i.photo,
        photoUrl: i.photoUrl,
      })),
    });
    if (url) window.location.href = url; // redirect to Stripe-hosted checkout
  }

  return (
    <main>
      <Section>
        <div className="container">
          <Breadcrumb aria-label={t("breadcrumbAriaLabel")}>
            <Link href="/">{tCommon("home")}</Link>
            <span>/</span>
            <Link href="/shop">{tCommon("shop")}</Link>
            <span>/</span>
            <span>{t("breadcrumbCurrent")}</span>
          </Breadcrumb>
          <SectionHead $align="left">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <h1>{t("title")}</h1>
          </SectionHead>

          {count === 0 ? (
            <CartEmpty>
              <p>{t("empty")}</p>
              <ButtonLink href="/shop" variant="primary">
                {t("browse")}
              </ButtonLink>
            </CartEmpty>
          ) : (
            <CartGrid>
              <CartItems>
                {items.map((item) => (
                  <CartItem key={item.id}>
                    <CartItemMain>
                      <h3>
                        <Link href={`/shop/${item.slug}`}>{item.name}</Link>
                      </h3>
                      <CartItemMeta>{item.metal}</CartItemMeta>
                      {(item.photoPreview || item.photo) && (
                        <CartItemPhotoRow>
                          {item.photoPreview ? (
                            <>
                              <CartItemThumb
                                src={item.photoPreview}
                                alt={
                                  item.photo
                                    ? t("uploadedPhotoAlt", { name: item.photo })
                                    : t("uploadedPhotoAltFallback")
                                }
                              />
                              {item.photo && (
                                <CartItemPhoto>{item.photo}</CartItemPhoto>
                              )}
                            </>
                          ) : (
                            <CartItemPhoto>
                              {t("photoLabel", { name: item.photo ?? "" })}
                            </CartItemPhoto>
                          )}
                        </CartItemPhotoRow>
                      )}
                      <CartRemove onClick={() => removeItem(item.id)}>
                        {t("remove")}
                      </CartRemove>
                    </CartItemMain>
                    <CartQty>
                      <button
                        aria-label={t("decreaseQuantity")}
                        onClick={() => setQty(item.id, item.qty - 1)}
                      >
                        −
                      </button>
                      <span>{item.qty}</span>
                      <button
                        aria-label={t("increaseQuantity")}
                        onClick={() => setQty(item.id, item.qty + 1)}
                      >
                        +
                      </button>
                    </CartQty>
                    <CartItemPrice>${item.price * item.qty}</CartItemPrice>
                  </CartItem>
                ))}
              </CartItems>

              <CartSummary>
                <h3>{t("summaryTitle")}</h3>
                <SummaryRow>
                  <span>{t("subtotal", { count })}</span>
                  <span>${subtotal}</span>
                </SummaryRow>
                <SummaryRow>
                  <span>{t("shipping")}</span>
                  <span>{t("free")}</span>
                </SummaryRow>
                <SummaryTotal>
                  <span>{t("total")}</span>
                  <span>${subtotal}</span>
                </SummaryTotal>
                <CartCheckout
                  variant="primary"
                  size="lg"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {loading ? t("redirecting") : t("checkout")}
                </CartCheckout>
                {error && <CartError>{error}</CartError>}
                <CartClear onClick={clear} disabled={loading}>
                  {t("clear")}
                </CartClear>
              </CartSummary>
            </CartGrid>
          )}
        </div>
      </Section>
    </main>
  );
}
