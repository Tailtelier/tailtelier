"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styled from "@emotion/styled";
import { authClient } from "@/lib/auth-client";
import { Button, ErrorText, Subtle, token } from "./ui";

const SheetHeading = styled.h1`
  font-family: ${token.sans};
  font-size: 1.32rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${token.ink};
  margin: 0;
`;

const Wrap = styled.div`
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 32px 20px;
  background: ${token.bg};
`;

const SplitSheet = styled.div`
  width: min(820px, 100%);
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  box-shadow: 0 18px 40px -28px rgba(20, 33, 28, 0.35);
  overflow: hidden;

  @media (max-width: 740px) {
    grid-template-columns: 1fr;
  }
`;

const DossierAside = styled.aside`
  background: ${token.forest};
  color: ${token.forestText};
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
  border-right: 1px solid ${token.forestDeep};

  @media (max-width: 740px) {
    padding: 20px 22px;
    gap: 16px;
    border-right: none;
    border-bottom: 1px solid ${token.forestDeep};
  }
`;

const AsideMark = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    font-size: 0.96rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${token.forestText};
  }

  small {
    font-family: ${token.mono};
    font-size: 0.68rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${token.forestMuted};
  }
`;

const AsideSummary = styled.p`
  margin: 14px 0 0;
  font-size: 0.84rem;
  line-height: 1.55;
  color: #c5d4cc;
`;

const StageSpecimen = styled.ol`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 0;
  border-top: 1px solid ${token.forestLine};
  border-bottom: 1px solid ${token.forestLine};

  @media (max-width: 740px) {
    display: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: ${token.mono};
    font-size: 0.72rem;
    letter-spacing: 0.04em;
    color: #c5d4cc;
  }
`;

const SpecimenDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone?: "ochre" | "sage" }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${({ tone }) =>
    tone === "ochre"
      ? "#e09242"
      : tone === "sage"
        ? "#8fb39e"
        : "rgba(243, 244, 241, 0.32)"};
  box-shadow: ${({ tone }) =>
    tone === "ochre" ? "0 0 0 3px rgba(224, 146, 66, 0.25)" : "none"};
`;

const AsideFoot = styled.p`
  margin: 0;
  font-family: ${token.mono};
  font-size: 0.68rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: ${token.forestMuted};
`;

const AuthSheet = styled.div`
  padding: 32px 32px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 640px) {
    padding: 24px 20px;
  }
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
    font-size: 0.82rem;
    font-weight: 600;
    color: ${token.inkSoft};
  }

  input {
    font-family: ${token.sans};
    font-size: 0.94rem;
    padding: 9px 12px;
    border-radius: ${token.radiusSm};
    border: 1px solid ${token.line};
    background: ${token.card};
    color: ${token.ink};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input:hover {
    border-color: ${token.lineStrong};
  }

  input:focus {
    outline: none;
    border-color: ${token.forest};
    box-shadow: 0 0 0 3px rgba(21, 40, 34, 0.14);
  }
`;

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  color: ${token.inkMuted};
  font-family: ${token.mono};
  font-size: 0.72rem;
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
  gap: 8px;
`;

const ModeRow = styled.div`
  display: flex;
  gap: 6px;
`;

const ModeTab = styled("button", {
  shouldForwardProp: (prop) => prop !== "active",
})<{ active: boolean }>`
  flex: 1;
  font-family: ${token.sans};
  font-size: 0.8rem;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: ${token.radiusSm};
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.forest : token.line)};
  background: ${({ active }) => (active ? token.forest : token.card)};
  color: ${({ active }) => (active ? token.forestText : token.inkSoft)};
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${({ active }) => (active ? token.forestHover : token.sageLine)};
    color: ${({ active }) => (active ? token.forestText : token.forest)};
    background: ${({ active }) => (active ? token.forestHover : token.sage)};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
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
  font-size: 0.78rem;
  font-weight: 600;
  color: ${token.forest};
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
  border-radius: 3px;
  transition: color 0.15s ease;

  &:hover:not(:disabled) {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const SuccessBanner = styled.div`
  border: 1px solid ${token.successLine};
  background: ${token.successBg};
  border-radius: ${token.radiusSm};
  padding: 11px 13px;
  font-size: 0.86rem;
  line-height: 1.45;
  color: ${token.success};
`;

const Notice = styled.p`
  margin: 0;
  font-size: 0.8rem;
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

function RegistrarDossierAside() {
  return (
    <DossierAside aria-label="Studio registrar overview">
      <div>
        <AsideMark>
          <strong>Tailtelier</strong>
          <small>Studio Registrar</small>
        </AsideMark>
        <AsideSummary>
          Internal accession ledger for reviewing uploaded pet portraits,
          managing proofing approvals, and tracking fulfillment.
        </AsideSummary>
      </div>

      <StageSpecimen aria-hidden="true">
        <li>
          <SpecimenDot tone="ochre" />
          01 Pending proof
        </li>
        <li>
          <SpecimenDot tone="sage" />
          02 Confirmed
        </li>
        <li>
          <SpecimenDot tone="sage" />
          03 Crafting
        </li>
        <li>
          <SpecimenDot />
          04 Shipped
        </li>
        <li>
          <SpecimenDot />
          05 Delivered
        </li>
      </StageSpecimen>

      <AsideFoot>
        INVITE-ONLY ACCESS · MFA ENFORCED · APPEND-ONLY AUDIT LOG
      </AsideFoot>
    </DossierAside>
  );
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
        <SplitSheet>
          <RegistrarDossierAside />
          <AuthSheet>
            <SheetHeading>Studio authentication unavailable</SheetHeading>
            <Subtle>
              Studio admin authentication is not configured in this environment.
              Set <code>DATABASE_URL</code>, <code>BETTER_AUTH_SECRET</code>, and{" "}
              <code>ADMIN_ALLOWED_EMAILS</code> to enable sign-in.
            </Subtle>
          </AuthSheet>
        </SplitSheet>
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

  const sheetTitle =
    step === "forgot-password"
      ? "Reset studio password"
      : step === "two-factor"
        ? "Two-factor verification"
        : "Sign in to Studio Registrar";

  return (
    <Wrap>
      <SplitSheet>
        <RegistrarDossierAside />
        <AuthSheet>
          <SheetHeading>{sheetTitle}</SheetHeading>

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
        </AuthSheet>
      </SplitSheet>
    </Wrap>
  );
}
