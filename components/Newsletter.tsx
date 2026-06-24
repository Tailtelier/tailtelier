"use client";

import styled from "@emotion/styled";
import { useState } from "react";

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

const mobile = "@media (max-width: 560px)";

const Form = styled.form`
  display: flex;
  gap: 10px;
  justify-content: center;
  max-width: 480px;
  margin: 0 auto;

  ${mobile} {
    /* Stack on narrow phones: a row of input + button is wider than the
       viewport and would push the layout sideways (horizontal-overflow band). */
    flex-direction: column;
  }
`;

const Input = styled.input`
  flex: 1;
  /* Allow the flex item to shrink below its intrinsic width so it can never
     force the row wider than the available space. */
  min-width: 0;
  padding: 14px 18px;
  border-radius: 999px;
  border: 1px solid #5a5042;
  background: rgba(255, 255, 255, 0.06);
  color: ${token.bg};
  font-size: 0.95rem;
  font-family: ${token.sans};

  &::placeholder {
    color: #9b9180;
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

  &:hover {
    transform: translateY(-2px);
    background: #c29a63;
  }
`;

export function Newsletter() {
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
        type="email"
        placeholder="you@email.com"
        aria-label="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <SubmitButton type="submit" disabled={sent}>
        {sent ? "Check your inbox ✓" : "Claim my Polaroid"}
      </SubmitButton>
    </Form>
  );
}
