"use client";

import styled from "@emotion/styled";
import { loginAction } from "@/app/admin/actions";
import { Brand, Button, Card, ErrorText, token } from "./ui";

const Wrap = styled.div`
  min-height: 70vh;
  display: grid;
  place-items: center;
  padding: 48px 24px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: min(380px, 100%);

  label {
    font-size: 0.85rem;
    font-weight: 600;
    color: ${token.inkSoft};
  }

  input {
    font-family: ${token.sans};
    font-size: 1rem;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid ${token.line};
    background: ${token.bg};
    color: ${token.ink};
  }

  input:focus {
    outline: 2px solid ${token.gold};
    outline-offset: 1px;
  }
`;

// The studio sign-in form. Submits a native POST to /api/admin/login, which
// verifies the password and sets the session cookie. `from` is forwarded so the
// user lands back where they were headed.
export function LoginForm({
  from,
  hasError,
}: {
  from?: string;
  hasError: boolean;
}) {
  return (
    <Wrap>
      <Card>
        <Brand style={{ marginBottom: 6 }}>
          Tailtelier <small>Studio admin</small>
        </Brand>
        <Form action={loginAction}>
          {from ? <input type="hidden" name="from" value={from} /> : null}
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
          />
          {hasError && <ErrorText>Incorrect password. Try again.</ErrorText>}
          <Button type="submit" style={{ marginTop: 4 }}>
            Sign in
          </Button>
        </Form>
      </Card>
    </Wrap>
  );
}
