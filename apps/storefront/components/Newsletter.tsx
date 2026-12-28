"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import { useTranslations } from "next-intl";

/**
 * Design tokens, inlined so this component (rendered inside the self-contained
 * CtaBand) does not depend on the `:root` custom properties declared in
 * globals.css. The font stack references the next/font CSS variable set on the
 * <html> element by app/layout.tsx.
 */
const token = {
  bg: "#f7f3ec",
  gold: "#b08d57",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const Form = styled.form`
  display: flex;
  gap: 10px;
  justify-content: center;
  max-width: 480px;
  margin: 0 auto;

  @media (max-width: 480px) {
    flex-direction: column;
  }
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  padding: 14px 18px;
  border-radius: 999px;
  border: 1px solid #5a5042;
  background: rgba(255, 255, 255, 0.06);
  color: ${token.bg};
  font-size: 0.95rem;
  font-family: ${token.sans};
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &::placeholder {
    color: #b5aa98;
  }

  &:hover {
    border-color: ${token.gold};
  }

  &:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.34);
  }
`;

const SubmitButton = styled.button`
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
  white-space: nowrap;
  background: ${token.gold};
  color: #1d1914;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    background: #c29a63;
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${token.bg};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.85;
    transform: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, box-shadow 0.2s ease;

    &:hover:not(:disabled),
    &:active:not(:disabled) {
      transform: none;
    }
  }

  @media (max-width: 480px) {
    width: 100%;
  }
`;

export function Newsletter() {
  const t = useTranslations("newsletter");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSent(true);
    setEmail("");
    setTimeout(() => setSent(false), 3000);
  }

  return (
    <Form onSubmit={handleSubmit}>
      <Input
        id="newsletter-email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder={t("placeholder")}
        aria-label={t("emailAriaLabel")}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <SubmitButton type="submit" disabled={sent} aria-live="polite">
        {sent ? t("submitted") : t("submit")}
      </SubmitButton>
    </Form>
  );
}
