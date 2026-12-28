"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styled from "@emotion/styled";
import {
  requestOrderAccess,
  type OrderLookupState,
} from "@/app/[locale]/orders/actions";

/**
 * Design tokens, inlined so this component is self-contained and doesn't depend
 * on the `:root` custom properties — matching the approach used by the order
 * pages, Header and Footer.
 */
const token = {
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  gold: "#b08d57",
  bgSoft: "#fffdf9",
  card: "#ffffff",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  radius: "18px",
  sans: "var(--font-inter), system-ui, sans-serif",
};

// The combined order lookup form. Access requires the order reference *and* the
// email the order was placed with, so both are collected here and verified
// server-side (see app/[locale]/orders/actions.ts). When `lockedRef` is given
// (the email gate on the order page, where the reference is already in the URL)
// the reference field is hidden and only the email is asked for.
export function OrderAccessForm({ lockedRef }: { lockedRef?: string }) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<
    OrderLookupState,
    FormData
  >(requestOrderAccess, null);

  return (
    <Form action={formAction} noValidate>
      <input type="hidden" name="locale" value={locale} />

      {lockedRef ? (
        <input type="hidden" name="ref" value={lockedRef} />
      ) : (
        <Field>
          <Label htmlFor="order-ref">{t("orderIdLabel")}</Label>
          <Input
            id="order-ref"
            name="ref"
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder={t("orderIdPlaceholder")}
            aria-describedby="order-ref-hint"
            aria-invalid={Boolean(state?.error)}
          />
          <Hint id="order-ref-hint">{t("orderIdHint")}</Hint>
        </Field>
      )}

      <Field>
        <Label htmlFor="order-email">{t("emailLabel")}</Label>
        <Input
          id="order-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
          aria-describedby="order-email-hint"
          aria-invalid={Boolean(state?.error)}
        />
        <Hint id="order-email-hint">{t("emailHint")}</Hint>
      </Field>

      {state?.error && <ErrorText role="alert">{t("lookupError")}</ErrorText>}

      <Submit type="submit" disabled={pending}>
        {pending ? t("lookupPending") : t("viewMyOrder")}
      </Submit>
    </Form>
  );
}

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 480px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 24px;
  box-shadow: ${token.shadowSm};
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Label = styled.label`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  color: ${token.inkSoft};
`;

const Input = styled.input`
  padding: 12px 14px;
  border: 1px solid ${token.line};
  border-radius: 12px;
  font-family: ${token.sans};
  font-size: 0.95rem;
  background: ${token.bgSoft};
  color: ${token.ink};
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    border-color: ${token.gold};
  }

  &:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.28);
  }
`;

const Hint = styled.p`
  color: ${token.inkSoft};
  font-size: 0.82rem;
`;

const ErrorText = styled.p`
  color: #b3392f;
  font-size: 0.88rem;
`;

const Submit = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  margin-top: 6px;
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
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    background: #1d1914;
    box-shadow: ${token.shadowSm};
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, box-shadow 0.2s ease;

    &:hover:not(:disabled),
    &:active:not(:disabled) {
      transform: none;
    }
  }
`;
