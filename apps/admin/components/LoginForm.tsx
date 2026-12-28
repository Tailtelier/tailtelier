"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styled from "@emotion/styled";
import { authClient } from "@/lib/auth-client";
import { Brand, Button, Card, ErrorText, Subtle, token } from "./ui";

const Wrap = styled.div`
  min-height: 75vh;
  display: grid;
  place-items: center;
  padding: 48px 24px;
`;

const AuthCard = styled(Card)`
  width: min(420px, 100%);
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 0.84rem;
    font-weight: 600;
    color: ${token.inkSoft};
  }

  input {
    font-family: ${token.sans};
    font-size: 0.98rem;
    padding: 11px 14px;
    border-radius: 12px;
    border: 1px solid ${token.line};
    background: ${token.bg};
    color: ${token.ink};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input:hover {
    border-color: ${token.gold};
  }

  input:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.28);
  }
`;

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  color: ${token.inkSoft};
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: ${token.line};
  }
`;

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const ModeRow = styled.div`
  display: flex;
  gap: 8px;
`;

const ModeTab = styled("button", {
  shouldForwardProp: (prop) => prop !== "active",
})<{ active: boolean }>`
  flex: 1;
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  padding: 8px 12px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.ink : token.line)};
  background: ${({ active }) => (active ? token.ink : "transparent")};
  color: ${({ active }) => (active ? "#fff" : token.inkSoft)};
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${token.ink};
    color: ${({ active }) => (active ? "#fff" : token.ink)};
    background: ${({ active }) => (active ? "#1d1914" : token.bgSoft)};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const LabelRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
`;

const LinkButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-family: ${token.sans};
  font-size: 0.8rem;
  font-weight: 600;
  color: ${token.goldDeep};
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
  border-radius: 3px;
  transition: color 0.15s ease;

  &:hover:not(:disabled) {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const SuccessBanner = styled.div`
  border: 1px solid #b9d7bf;
  background: #f3faf4;
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 0.88rem;
  line-height: 1.45;
  color: #214a29;
`;

const Notice = styled.p`
  margin: 0;
  font-size: 0.82rem;
  color: ${token.inkSoft};
  border-top: 1px solid ${token.line};
  padding-top: 12px;
`;

type Step = "credentials" | "two-factor" | "forgot-password";
type TwoFactorMode = "totp" | "backup";

function formatAuthError(
  err: { message?: string | null; status?: number } | null | undefined,
  fallback: string
): string {
  if (err?.status === 429) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  return err?.message || fallback;
}

// Invite-only studio sign-in form supporting Email + Password (+ mandatory
// TOTP / backup-code 2FA challenge), password reset email request, WebAuthn
// Passkeys, and optional Google OAuth. Intentionally contains no
// self-registration / sign-up affordance.
export function LoginForm({
  from,
  googleEnabled,
  emailResetEnabled = false,
  authConfigured,
  initialError,
  initialNotice,
}: {
  from: string;
  googleEnabled: boolean;
  emailResetEnabled?: boolean;
  authConfigured: boolean;
  initialError?: string;
  initialNotice?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [twoFactorMode, setTwoFactorMode] = useState<TwoFactorMode>("totp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null);
  const [resetRequested, setResetRequested] = useState(false);

  if (!authConfigured) {
    return (
      <Wrap>
        <AuthCard>
          <Brand>
            Tailtelier <small>Studio admin</small>
          </Brand>
          <Subtle>
            Studio admin authentication is not configured in this environment.
            Set <code>DATABASE_URL</code>, <code>BETTER_AUTH_SECRET</code>, and{" "}
            <code>ADMIN_ALLOWED_EMAILS</code> to enable sign-in.
          </Subtle>
        </AuthCard>
      </Wrap>
    );
  }

  async function handlePasswordSignIn(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.error) {
        setError(
          formatAuthError(res.error, "Invalid email or password. Try again.")
        );
        return;
      }

      const payload = res.data as { twoFactorRedirect?: boolean } | null;
      if (payload?.twoFactorRedirect) {
        setCode("");
        setTwoFactorMode("totp");
        setStep("two-factor");
        return;
      }

      router.push(from);
      router.refresh();
    } catch {
      setError("Could not complete sign-in. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifySecondFactor(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = code.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res =
        twoFactorMode === "totp"
          ? await authClient.twoFactor.verifyTotp({
              code: trimmed,
              trustDevice: false,
            })
          : await authClient.twoFactor.verifyBackupCode({
              code: trimmed,
              trustDevice: false,
            });

      if (res.error) {
        setError(
          formatAuthError(
            res.error,
            twoFactorMode === "totp"
              ? "Invalid authenticator code. Try again."
              : "Invalid backup code. Try again."
          )
        );
        return;
      }

      router.push(from);
      router.refresh();
    } catch {
      setError("Could not verify your code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePasskeySignIn() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.signIn.passkey();
      if (res?.error) {
        setError(
          formatAuthError(res.error, "Passkey sign-in failed or was cancelled.")
        );
        return;
      }
      router.push(from);
      router.refresh();
    } catch {
      setError("Passkey sign-in failed or is unavailable on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: from,
        errorCallbackURL: "/login?error=oauth",
      });
      if (res?.error) {
        setError(
          formatAuthError(res.error, "Google sign-in could not be started.")
        );
        setBusy(false);
      }
    } catch {
      setError("Google sign-in could not be started.");
      setBusy(false);
    }
  }

  async function handleRequestPasswordReset(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authClient.requestPasswordReset({
        email: normalizedEmail,
        redirectTo: "/reset-password",
      });
      if (res.error) {
        setError(
          formatAuthError(
            res.error,
            "Could not request a password reset. Try again."
          )
        );
        return;
      }
      setResetRequested(true);
    } catch {
      setError("Could not request a password reset. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Wrap>
      <AuthCard>
        <Brand>
          Tailtelier <small>Studio admin</small>
        </Brand>

        {step === "credentials" ? (
          <>
            <Subtle>Sign in with your authorized studio account.</Subtle>

            {notice && <SuccessBanner role="status">{notice}</SuccessBanner>}

            <Form onSubmit={handlePasswordSignIn}>
              <Field>
                <label htmlFor="admin-email">Email</label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username webauthn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@tailtelier.com"
                  autoFocus
                  required
                />
              </Field>

              <Field>
                <LabelRow>
                  <label htmlFor="admin-password">Password</label>
                  {emailResetEnabled && (
                    <LinkButton
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setStep("forgot-password");
                        setResetRequested(false);
                        setError(null);
                        setNotice(null);
                      }}
                    >
                      Forgot password?
                    </LinkButton>
                  )}
                </LabelRow>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>

              {error && <ErrorText role="alert">{error}</ErrorText>}

              <Button type="submit" disabled={busy} style={{ marginTop: 4 }}>
                {busy ? "Signing in…" : "Sign in"}
              </Button>
            </Form>

            <Divider>or</Divider>

            <Stack>
              <Button
                type="button"
                variant="ghost"
                onClick={handlePasskeySignIn}
                disabled={busy}
              >
                Sign in with Passkey
              </Button>

              {googleEnabled && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleGoogleSignIn}
                  disabled={busy}
                >
                  Continue with Google
                </Button>
              )}
            </Stack>

            <Notice>
              Invite-only portal. Contact a studio administrator to provision
              access.
            </Notice>
          </>
        ) : step === "forgot-password" ? (
          <>
            <Subtle>
              Enter your authorized studio email address and we&apos;ll send a
              one-time password reset link.
            </Subtle>

            {resetRequested ? (
              <>
                <SuccessBanner role="status">
                  If that email is registered and authorized, a password reset
                  link has been sent. The link expires in 30 minutes.
                </SuccessBanner>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setStep("credentials");
                    setResetRequested(false);
                    setError(null);
                  }}
                >
                  Back to sign in
                </Button>
              </>
            ) : (
              <Form onSubmit={handleRequestPasswordReset}>
                <Field>
                  <label htmlFor="admin-reset-email">Email</label>
                  <input
                    id="admin-reset-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@tailtelier.com"
                    autoFocus
                    required
                  />
                </Field>

                {error && <ErrorText role="alert">{error}</ErrorText>}

                <Button type="submit" disabled={busy} style={{ marginTop: 4 }}>
                  {busy ? "Sending link…" : "Send reset link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setStep("credentials");
                    setResetRequested(false);
                    setError(null);
                  }}
                >
                  Back to sign in
                </Button>
              </Form>
            )}

            <Notice>
              Resetting your password signs out existing sessions and keeps your
              MFA requirements active.
            </Notice>
          </>
        ) : (
          <>
            <Subtle>
              Enter the verification code from your authenticator app or a
              one-time backup code.
            </Subtle>

            <ModeRow role="tablist" aria-label="Verification method">
              <ModeTab
                type="button"
                role="tab"
                aria-selected={twoFactorMode === "totp"}
                active={twoFactorMode === "totp"}
                onClick={() => {
                  setTwoFactorMode("totp");
                  setCode("");
                  setError(null);
                }}
              >
                Authenticator app
              </ModeTab>
              <ModeTab
                type="button"
                role="tab"
                aria-selected={twoFactorMode === "backup"}
                active={twoFactorMode === "backup"}
                onClick={() => {
                  setTwoFactorMode("backup");
                  setCode("");
                  setError(null);
                }}
              >
                Backup code
              </ModeTab>
            </ModeRow>

            <Form onSubmit={handleVerifySecondFactor}>
              <Field>
                <label htmlFor="admin-2fa-code">
                  {twoFactorMode === "totp"
                    ? "6-digit authenticator code"
                    : "Backup code"}
                </label>
                <input
                  id="admin-2fa-code"
                  name="code"
                  type="text"
                  inputMode={twoFactorMode === "totp" ? "numeric" : "text"}
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={
                    twoFactorMode === "totp" ? "123456" : "abcde-fghij"
                  }
                  autoFocus
                  required
                />
              </Field>

              {error && <ErrorText role="alert">{error}</ErrorText>}

              <Button type="submit" disabled={busy}>
                {busy ? "Verifying…" : "Verify and sign in"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setStep("credentials");
                  setCode("");
                  setError(null);
                }}
              >
                Back to sign in
              </Button>
            </Form>
          </>
        )}
      </AuthCard>
    </Wrap>
  );
}
