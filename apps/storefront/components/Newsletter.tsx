"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { salon } from "./salonTokens";

const Form = styled.form`
  display: flex;
  gap: 10px;
  width: 100%;

  @media (max-width: 520px) {
    flex-direction: column;
  }
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  padding: 12px 16px;
  border-radius: 999px;
  border: 1px solid ${salon.espressoLineStrong};
  background: rgba(255, 253, 249, 0.09);
  color: ${salon.espressoInk};
  font-size: 0.92rem;
  font-family: ${salon.sans};
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;

  &::placeholder {
    color: ${salon.espressoMuted};
  }

  &:hover {
    border-color: ${salon.espressoGold};
    background: rgba(255, 253, 249, 0.12);
  }

  &:focus {
    outline: none;
    border-color: ${salon.espressoGold};
    background: rgba(255, 253, 249, 0.14);
    box-shadow: 0 0 0 3px rgba(212, 183, 134, 0.28);
  }
`;

const SubmitButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${salon.sans};
  font-weight: 600;
  font-size: 0.88rem;
  padding: 12px 22px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  background: ${salon.espressoGold};
  color: ${salon.espressoGoldInk};
  transition: transform 0.15s ease, background 0.18s ease, box-shadow 0.18s ease;

  &:hover:not(:disabled) {
    background: ${salon.espressoGoldHover};
    transform: translateY(-1px);
    box-shadow: 0 10px 26px -14px rgba(10, 8, 6, 0.55);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.espressoInk};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.85;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease;

    &:hover:not(:disabled),
    &:active:not(:disabled) {
      transform: none;
    }
  }

  @media (max-width: 520px) {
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
