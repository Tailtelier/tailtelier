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
  ink: "#f2f0ec",
  inkSoft: "#a7a39b",
  line: "rgba(242, 240, 236, 0.14)",
  lineStrong: "rgba(242, 240, 236, 0.24)",
  gold: "#c9b896",
  goldHover: "#d8c9aa",
  accentInk: "#111214",
  bgSoft: "#0f1012",
  card: "#16181c",
  danger: "#e27878",
  shadowSm: "0 12px 30px -16px rgba(0, 0, 0, 0.72)",
  radius: "10px",
  sans: "var(--font-sans), system-ui, sans-serif",
};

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
  border: 1px solid ${token.lineStrong};
  border-radius: ${token.radius};
  padding: 26px;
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
  border: 1px solid ${token.lineStrong};
  border-radius: 8px;
  font-family: ${token.sans};
  font-size: 0.95rem;
  background: ${token.bgSoft};
  color: ${token.ink};
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &::placeholder {
    color: #7f7c75;
  }

  &:hover {
    border-color: ${token.gold};
  }

  &:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(201, 184, 150, 0.24);
  }
`;

const Hint = styled.p`
  color: ${token.inkSoft};
  font-size: 0.82rem;
`;

const ErrorText = styled.p`
  color: ${token.danger};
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
  font-size: 0.92rem;
  padding: 12px 26px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  background: ${token.gold};
  color: ${token.accentInk};
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.18s ease, box-shadow 0.18s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    background: ${token.goldHover};
    box-shadow: ${token.shadowSm};
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${token.ink};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease;

    &:hover:not(:disabled),
    &:active:not(:disabled) {
      transform: none;
    }
  }
`;
