"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styled from "@emotion/styled";
import { authClient } from "@/lib/auth-client";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
} from "@/lib/auth-config";
import type { AdminUserSummary } from "@/lib/session";
import { QrCodeSvg } from "./QrCodeSvg";
import {
  Button,
  Card,
  Container,
  ErrorText,
  PageTitle,
  Subtle,
  mobile,
  token,
} from "./ui";

type PasskeyRecord = {
  id: string;
  name?: string | null;
  deviceType?: string;
  backedUp?: boolean;
  createdAt?: string | Date | null;
};

type SessionRecord = {
  id: string;
  token: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string | Date;
  expiresAt: string | Date;
};

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 24px;
`;

const Banner = styled.div`
  border: 1px solid ${token.gold};
  background: ${token.bgSoft};
  border-radius: 14px;
  padding: 16px 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  p {
    margin: 0;
    font-size: 0.92rem;
    color: ${token.ink};
  }
`;

const SuccessBanner = styled.div`
  border: 1px solid #b9d7bf;
  background: #f3faf4;
  border-radius: 14px;
  padding: 16px 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  p {
    margin: 0;
    font-size: 0.92rem;
    color: #214a29;
    font-weight: 500;
  }
`;

const CardHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
`;

const SectionTitle = styled.h2`
  font-family: ${token.serif};
  font-size: 1.2rem;
  font-weight: 600;
  margin: 0;
`;

const StatusPill = styled.span<{ active: boolean }>`
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid ${({ active }) => (active ? "#b9d7bf" : token.line)};
  background: ${({ active }) => (active ? "#f3faf4" : token.bgSoft)};
  color: ${({ active }) => (active ? "#214a29" : token.inkSoft)};
`;

const FormRow = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  margin-top: 14px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 220px;
  flex: 1 1 240px;

  label {
    font-size: 0.84rem;
    font-weight: 600;
    color: ${token.inkSoft};
  }

  input {
    font-family: ${token.sans};
    font-size: 0.95rem;
    padding: 10px 14px;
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

const EnrollmentGrid = styled.div`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 24px;
  align-items: start;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid ${token.line};

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const SecretBox = styled.code`
  display: inline-block;
  font-size: 0.86rem;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: 10px;
  padding: 8px 12px;
  color: ${token.ink};
  word-break: break-all;
  margin-top: 6px;
`;

const BackupGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 8px;
  margin-top: 10px;
`;

const BackupCode = styled.code`
  font-size: 0.85rem;
  padding: 6px 10px;
  border-radius: 8px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  text-align: center;
  color: ${token.ink};
`;

const List = styled.ul`
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const ListItem = styled.li`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid ${token.line};
  background: ${token.bgSoft};
`;

const ItemMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong {
    font-size: 0.92rem;
    color: ${token.ink};
  }

  span {
    font-size: 0.82rem;
    color: ${token.inkSoft};
    word-break: break-word;
  }
`;

const ActionRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
`;

const PasswordForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 14px;
`;

const PasswordGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
`;

const CheckboxLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.88rem;
  color: ${token.ink};
  cursor: pointer;
  user-select: none;

  input {
    width: 16px;
    height: 16px;
    accent-color: ${token.ink};
  }
`;

function extractSecretFromTotpUri(uri: string): string | null {
  try {
    return new URL(uri).searchParams.get("secret");
  } catch {
    return null;
  }
}

function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function summarizeUserAgent(ua: string | null | undefined): string {
  if (!ua) return "Unknown browser";
  if (ua.length <= 72) return ua;
  return `${ua.slice(0, 69)}…`;
}

// Security management console shared between `/mfa-setup` (first-time /
// un-MFA'd sessions) and `/security` (ongoing password, TOTP 2FA, WebAuthn
// Passkeys, and revocable Postgres session management).
export function SecuritySettings({
  user,
  currentSessionId,
  mfaRequired,
  hasPasskeyInitial,
  hasGoogleAccount = false,
  googleEnabled = true,
  hasCredentialAccount,
  returnTo = "/orders",
}: {
  user: AdminUserSummary;
  currentSessionId: string;
  mfaRequired: boolean;
  hasPasskeyInitial: boolean;
  hasGoogleAccount?: boolean;
  googleEnabled?: boolean;
  hasCredentialAccount: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const hasExistingMfa =
    user.twoFactorEnabled || hasPasskeyInitial || hasGoogleAccount;
  const requireExistingMfaVerification = mfaRequired && hasExistingMfa;

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    user.twoFactorEnabled
  );
  const [mfaUnlocked, setMfaUnlocked] = useState(!mfaRequired);

  // TOTP enrollment / management state
  const [totpPassword, setTotpPassword] = useState("");
  const [pendingTotpUri, setPendingTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [totpBusy, setTotpBusy] = useState(false);
  const [totpError, setTotpError] = useState<string | null>(null);
  const [totpNotice, setTotpNotice] = useState<string | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Passkey state
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
  const [passkeysLoading, setPasskeysLoading] = useState(!mfaRequired);
  const [passkeyName, setPasskeyName] = useState("");
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);
  const [passkeyNotice, setPasskeyNotice] = useState<string | null>(null);

  // Google re-verification & sign-out state (used when mfaRequired with existing factors)
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  // Sessions state
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(!mfaRequired);
  const [sessionsBusy, setSessionsBusy] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const loadPasskeys = useCallback(async () => {
    setPasskeysLoading(true);
    try {
      const res = await authClient.passkey.listUserPasskeys();
      if (res.data) {
        setPasskeys(res.data as PasskeyRecord[]);
      }
    } catch {
      setPasskeyError("Could not load registered passkeys.");
    } finally {
      setPasskeysLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const res = await authClient.listSessions();
      if (res.error) {
        setSessionsError(
          res.error.message || "Could not load active sessions."
        );
      } else if (res.data) {
        setSessions(res.data as SessionRecord[]);
      }
    } catch {
      setSessionsError("Could not load active sessions.");
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Un-MFA'd sessions on `/mfa-setup` are blocked server-side from listing
    // sessions or passkeys until MFA is verified.
    if (mfaRequired) {
      return;
    }
    loadPasskeys();
    loadSessions();
  }, [mfaRequired, loadPasskeys, loadSessions]);

  async function handleStartTotpEnrollment(e: FormEvent) {
    e.preventDefault();
    if (totpBusy) return;
    setTotpBusy(true);
    setTotpError(null);
    setTotpNotice(null);
    try {
      const res = await authClient.twoFactor.enable({
        password: totpPassword,
      });
      if (res.error || !res.data) {
        setTotpError(
          res.error?.message || "Could not start authenticator setup."
        );
        return;
      }
      const data = res.data as { totpURI?: string; backupCodes?: string[] };
      if (!data.totpURI) {
        setTotpError("Server did not return a TOTP setup URI.");
        return;
      }
      setPendingTotpUri(data.totpURI);
      setBackupCodes(data.backupCodes ?? null);
      setTotpPassword("");
    } catch {
      setTotpError("Could not start authenticator setup.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleVerifyTotpEnrollment(e: FormEvent) {
    e.preventDefault();
    if (totpBusy) return;
    setTotpBusy(true);
    setTotpError(null);
    try {
      const res = await authClient.twoFactor.verifyTotp({
        code: totpCode.trim(),
        trustDevice: false,
      });
      if (res.error) {
        setTotpError(
          res.error.message || "Invalid verification code. Try again."
        );
        return;
      }
      setTwoFactorEnabled(true);
      setPendingTotpUri(null);
      setTotpCode("");
      setMfaUnlocked(true);
      setTotpNotice(
        "Authenticator app 2FA is active. Save your backup codes in a password manager before leaving this page."
      );
      if (!mfaRequired) {
        router.refresh();
      }
    } catch {
      setTotpError("Could not verify authenticator code.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleRegenerateBackupCodes(e: FormEvent) {
    e.preventDefault();
    if (totpBusy) return;
    setTotpBusy(true);
    setTotpError(null);
    setTotpNotice(null);
    try {
      const res = await authClient.twoFactor.generateBackupCodes({
        password: totpPassword,
      });
      if (res.error || !res.data) {
        setTotpError(
          res.error?.message || "Could not regenerate backup codes."
        );
        return;
      }
      setBackupCodes(res.data.backupCodes);
      setTotpPassword("");
      setTotpNotice(
        "New backup codes generated. Previous backup codes are no longer valid."
      );
    } catch {
      setTotpError("Could not regenerate backup codes.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleDisableTotp() {
    if (totpBusy) return;
    if (hasCredentialAccount && !totpPassword) {
      setTotpError("Enter your current password to disable authenticator 2FA.");
      return;
    }
    setTotpBusy(true);
    setTotpError(null);
    setTotpNotice(null);
    try {
      const res = await authClient.twoFactor.disable({
        password: totpPassword,
      });
      if (res.error) {
        setTotpError(res.error.message || "Could not disable 2FA.");
        return;
      }
      setTwoFactorEnabled(false);
      setPendingTotpUri(null);
      setBackupCodes(null);
      setTotpPassword("");
      setTotpNotice("Authenticator app 2FA disabled.");
      router.refresh();
    } catch {
      setTotpError("Could not disable 2FA.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleAddPasskey(e: FormEvent) {
    e.preventDefault();
    if (passkeyBusy) return;
    setPasskeyBusy(true);
    setPasskeyError(null);
    setPasskeyNotice(null);
    try {
      const trimmed = passkeyName.trim();
      const res = await authClient.passkey.addPasskey({
        ...(trimmed ? { name: trimmed } : {}),
      });
      if (res?.error) {
        setPasskeyError(
          res.error.message || "Passkey registration failed or was cancelled."
        );
        return;
      }
      setPasskeyName("");
      setMfaUnlocked(true);
      setPasskeyNotice("Passkey registered and verified for this session.");
      await loadPasskeys();
      if (!mfaRequired) {
        router.refresh();
      }
    } catch {
      setPasskeyError("Passkey registration failed or is unavailable.");
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function handleVerifyExistingPasskey() {
    if (passkeyBusy || googleBusy || signingOut) return;
    setPasskeyBusy(true);
    setPasskeyError(null);
    try {
      const res = await authClient.signIn.passkey();
      if (res?.error) {
        setPasskeyError(
          res.error.message || "Passkey verification failed or was cancelled."
        );
        return;
      }
      router.push(returnTo);
      router.refresh();
    } catch {
      setPasskeyError("Passkey verification failed on this device.");
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function handleVerifyWithGoogle() {
    if (googleBusy || passkeyBusy || signingOut) return;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: returnTo,
        errorCallbackURL: "/login?error=oauth",
      });
      if (res?.error) {
        setGoogleError(
          res.error.message || "Google sign-in could not be started."
        );
        setGoogleBusy(false);
      }
    } catch {
      setGoogleError("Google sign-in could not be started.");
      setGoogleBusy(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
      setSigningOut(false);
    }
  }

  async function handleDeletePasskey(id: string) {
    if (passkeyBusy) return;
    setPasskeyBusy(true);
    setPasskeyError(null);
    setPasskeyNotice(null);
    try {
      const res = await authClient.passkey.deletePasskey({ id });
      if (res.error) {
        setPasskeyError(res.error.message || "Could not remove passkey.");
        return;
      }
      setPasskeyNotice("Passkey removed.");
      await loadPasskeys();
      router.refresh();
    } catch {
      setPasskeyError("Could not remove passkey.");
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function handleRevokeSession(tokenToRevoke: string) {
    if (sessionsBusy) return;
    setSessionsBusy(true);
    setSessionsError(null);
    try {
      const res = await authClient.revokeSession({ token: tokenToRevoke });
      if (res.error) {
        setSessionsError(res.error.message || "Could not revoke session.");
        return;
      }
      await loadSessions();
    } catch {
      setSessionsError("Could not revoke session.");
    } finally {
      setSessionsBusy(false);
    }
  }

  async function handleRevokeOtherSessions() {
    if (sessionsBusy) return;
    setSessionsBusy(true);
    setSessionsError(null);
    try {
      const res = await authClient.revokeOtherSessions();
      if (res.error) {
        setSessionsError(
          res.error.message || "Could not revoke other sessions."
        );
        return;
      }
      await loadSessions();
    } catch {
      setSessionsError("Could not revoke other sessions.");
    } finally {
      setSessionsBusy(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (passwordBusy) return;
    setPasswordError(null);
    setPasswordNotice(null);

    if (newPassword.length < ADMIN_PASSWORD_MIN_LENGTH) {
      setPasswordError(
        `New password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters.`
      );
      return;
    }
    if (newPassword.length > ADMIN_PASSWORD_MAX_LENGTH) {
      setPasswordError(
        `New password must be ${ADMIN_PASSWORD_MAX_LENGTH} characters or fewer.`
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError(
        "New password must be different from your current password."
      );
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });
      if (res.error) {
        const status = (res.error as { status?: number }).status;
        setPasswordError(
          status === 429
            ? "Too many attempts. Please wait a minute and try again."
            : res.error.message || "Could not update password."
        );
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice(
        revokeOtherSessions
          ? "Password updated and all other sessions signed out."
          : "Password updated."
      );
      await loadSessions();
      router.refresh();
    } catch {
      setPasswordError("Could not update password.");
    } finally {
      setPasswordBusy(false);
    }
  }

  async function handleCopyBackupCodes() {
    if (!backupCodes || backupCodes.length === 0) return;
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  const manualSecret = pendingTotpUri
    ? extractSecretFromTotpUri(pendingTotpUri)
    : null;

  if (requireExistingMfaVerification) {
    const canVerifyGoogle = hasGoogleAccount && googleEnabled;
    const verificationBusy = passkeyBusy || googleBusy || signingOut;
    return (
      <Container>
        <PageTitle>Verify your identity</PageTitle>
        <Subtle>
          Signed in as <strong>{user.email}</strong>. Multi-factor
          authentication is already enabled on this account.
        </Subtle>

        <Stack>
          <Card>
            <CardHeader>
              <SectionTitle>MFA verification required</SectionTitle>
            </CardHeader>
            <Subtle>
              Your password-only session cannot access studio orders or modify
              security settings.{" "}
              {hasPasskeyInitial || canVerifyGoogle
                ? "Verify with an existing factor below, or sign out to sign in another way."
                : "Sign out and sign back in with your existing authenticator app or recovery method."}
            </Subtle>

            <ActionRow>
              {hasPasskeyInitial && (
                <Button
                  type="button"
                  onClick={handleVerifyExistingPasskey}
                  disabled={verificationBusy}
                >
                  {passkeyBusy ? "Verifying…" : "Verify with existing Passkey"}
                </Button>
              )}
              {canVerifyGoogle && (
                <Button
                  type="button"
                  variant={hasPasskeyInitial ? "ghost" : "primary"}
                  onClick={handleVerifyWithGoogle}
                  disabled={verificationBusy}
                >
                  {googleBusy ? "Redirecting…" : "Sign in with Google"}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={handleSignOut}
                disabled={verificationBusy}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </Button>
            </ActionRow>

            {passkeyError && <ErrorText role="alert">{passkeyError}</ErrorText>}
            {googleError && <ErrorText role="alert">{googleError}</ErrorText>}
          </Card>
        </Stack>
      </Container>
    );
  }

  return (
    <Container>
      <PageTitle>{mfaRequired ? "Set up MFA" : "Account security"}</PageTitle>
      <Subtle>
        Signed in as <strong>{user.email}</strong>.{" "}
        {mfaRequired
          ? "Enroll an authenticator app (TOTP) or a WebAuthn passkey to unlock the studio admin portal."
          : `Manage ${hasCredentialAccount ? "your password, " : ""}authenticator app 2FA, WebAuthn passkeys, and active sessions.`}
      </Subtle>

      <Stack>
        {mfaRequired && !mfaUnlocked && (
          <Banner role="status">
            <p>
              <strong>MFA required:</strong> Enroll an authenticator app (TOTP)
              or a WebAuthn passkey before accessing studio orders, customer
              messages, or refunds.
            </p>
          </Banner>
        )}

        {mfaRequired && mfaUnlocked && (
          <SuccessBanner role="status">
            <p>
              MFA is configured for your account. You can now access the studio
              admin portal.
            </p>
            <Button
              type="button"
              onClick={() => window.location.assign(returnTo)}
            >
              Continue to Orders
            </Button>
          </SuccessBanner>
        )}

        {/* TOTP Authenticator App 2FA */}
        <Card>
          <CardHeader>
            <SectionTitle>Authenticator app (TOTP 2FA)</SectionTitle>
            <StatusPill active={twoFactorEnabled}>
              {twoFactorEnabled ? "Enabled" : "Not enabled"}
            </StatusPill>
          </CardHeader>
          <Subtle>
            Use an authenticator app (1Password, Apple Passwords, Google
            Authenticator, or Authy) for 6-digit verification codes plus
            one-time recovery backup codes.
          </Subtle>

          {!twoFactorEnabled && !pendingTotpUri && (
            <FormRow onSubmit={handleStartTotpEnrollment}>
              {hasCredentialAccount && (
                <Field>
                  <label htmlFor="totp-enable-password">Current password</label>
                  <input
                    id="totp-enable-password"
                    type="password"
                    autoComplete="current-password"
                    value={totpPassword}
                    onChange={(e) => setTotpPassword(e.target.value)}
                    required
                  />
                </Field>
              )}
              <Button type="submit" disabled={totpBusy}>
                {totpBusy ? "Preparing…" : "Set up authenticator app"}
              </Button>
            </FormRow>
          )}

          {pendingTotpUri && (
            <EnrollmentGrid>
              <QrCodeSvg value={pendingTotpUri} />
              <div>
                <Subtle>
                  1. Scan this QR code with your authenticator app, or enter the
                  setup key manually:
                </Subtle>
                {manualSecret && <SecretBox>{manualSecret}</SecretBox>}

                <FormRow onSubmit={handleVerifyTotpEnrollment}>
                  <Field>
                    <label htmlFor="totp-verify-code">
                      2. Enter the 6-digit code from your app
                    </label>
                    <input
                      id="totp-verify-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="123456"
                      required
                    />
                  </Field>
                  <Button type="submit" disabled={totpBusy}>
                    {totpBusy ? "Verifying…" : "Verify & enable"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={totpBusy}
                    onClick={() => {
                      setPendingTotpUri(null);
                      setBackupCodes(null);
                      setTotpCode("");
                      setTotpError(null);
                    }}
                  >
                    Cancel
                  </Button>
                </FormRow>
              </div>
            </EnrollmentGrid>
          )}

          {backupCodes && backupCodes.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <Subtle>
                <strong>Backup recovery codes:</strong> Store these codes
                securely. Each code works once if you lose access to your
                authenticator device.
              </Subtle>
              <BackupGrid>
                {backupCodes.map((c) => (
                  <BackupCode key={c}>{c}</BackupCode>
                ))}
              </BackupGrid>
              <ActionRow>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCopyBackupCodes}
                >
                  {copiedCodes ? "Copied!" : "Copy backup codes"}
                </Button>
              </ActionRow>
            </div>
          )}

          {!mfaRequired && twoFactorEnabled && (
            <FormRow onSubmit={handleRegenerateBackupCodes}>
              {hasCredentialAccount && (
                <Field>
                  <label htmlFor="totp-manage-password">
                    Current password (required to manage 2FA)
                  </label>
                  <input
                    id="totp-manage-password"
                    type="password"
                    autoComplete="current-password"
                    value={totpPassword}
                    onChange={(e) => setTotpPassword(e.target.value)}
                    required
                  />
                </Field>
              )}
              <Button type="submit" variant="ghost" disabled={totpBusy}>
                Regenerate backup codes
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={totpBusy}
                onClick={handleDisableTotp}
              >
                Disable 2FA
              </Button>
            </FormRow>
          )}

          {totpNotice && (
            <Subtle style={{ marginTop: 10, color: token.ink }}>
              {totpNotice}
            </Subtle>
          )}
          {totpError && <ErrorText role="alert">{totpError}</ErrorText>}
        </Card>

        {/* WebAuthn Passkeys */}
        <Card>
          <CardHeader>
            <SectionTitle>Passkeys (WebAuthn)</SectionTitle>
            <StatusPill active={passkeys.length > 0}>
              {passkeys.length > 0
                ? `${passkeys.length} registered`
                : "None registered"}
            </StatusPill>
          </CardHeader>
          <Subtle>
            Sign in phishing-free with Touch ID, Face ID, Windows Hello, or a
            hardware security key (user verification required).
          </Subtle>

          <FormRow onSubmit={handleAddPasskey}>
            <Field>
              <label htmlFor="passkey-label">Passkey label (optional)</label>
              <input
                id="passkey-label"
                type="text"
                value={passkeyName}
                onChange={(e) => setPasskeyName(e.target.value)}
                placeholder="e.g. MacBook Touch ID or YubiKey"
              />
            </Field>
            <Button type="submit" disabled={passkeyBusy}>
              {passkeyBusy ? "Waiting for device…" : "Register passkey"}
            </Button>
          </FormRow>

          {passkeyNotice && (
            <Subtle style={{ marginTop: 10, color: token.ink }}>
              {passkeyNotice}
            </Subtle>
          )}
          {passkeyError && <ErrorText role="alert">{passkeyError}</ErrorText>}

          {passkeysLoading ? (
            <Subtle style={{ marginTop: 14 }}>Loading passkeys…</Subtle>
          ) : passkeys.length === 0 ? (
            <Subtle style={{ marginTop: 14 }}>
              No passkeys registered yet.
            </Subtle>
          ) : (
            <List>
              {passkeys.map((pk) => (
                <ListItem key={pk.id}>
                  <ItemMeta>
                    <strong>{pk.name || "Passkey"}</strong>
                    <span>
                      {pk.deviceType ? `${pk.deviceType} · ` : ""}
                      {pk.backedUp ? "Synced" : "Device-bound"}
                      {pk.createdAt
                        ? ` · Added ${formatDateTime(pk.createdAt)}`
                        : ""}
                    </span>
                  </ItemMeta>
                  {!mfaRequired && (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={passkeyBusy}
                      onClick={() => handleDeletePasskey(pk.id)}
                    >
                      Remove
                    </Button>
                  )}
                </ListItem>
              ))}
            </List>
          )}
        </Card>

        {!mfaRequired && hasCredentialAccount && (
          <Card>
            <CardHeader>
              <SectionTitle>Password</SectionTitle>
            </CardHeader>
            <Subtle>
              Update your studio account password (at least{" "}
              {ADMIN_PASSWORD_MIN_LENGTH} characters).
            </Subtle>

            <PasswordForm onSubmit={handleChangePassword}>
              <PasswordGrid>
                <Field>
                  <label htmlFor="change-current-password">
                    Current account password
                  </label>
                  <input
                    id="change-current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </Field>
                <Field>
                  <label htmlFor="change-new-password">New password</label>
                  <input
                    id="change-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={ADMIN_PASSWORD_MIN_LENGTH}
                    maxLength={ADMIN_PASSWORD_MAX_LENGTH}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={`At least ${ADMIN_PASSWORD_MIN_LENGTH} characters`}
                    required
                  />
                </Field>
                <Field>
                  <label htmlFor="change-confirm-password">
                    Confirm new password
                  </label>
                  <input
                    id="change-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={ADMIN_PASSWORD_MIN_LENGTH}
                    maxLength={ADMIN_PASSWORD_MAX_LENGTH}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </Field>
              </PasswordGrid>

              <CheckboxLabel htmlFor="change-revoke-other-sessions">
                <input
                  id="change-revoke-other-sessions"
                  type="checkbox"
                  checked={revokeOtherSessions}
                  onChange={(e) => setRevokeOtherSessions(e.target.checked)}
                />
                Sign out all other active sessions
              </CheckboxLabel>

              <div>
                <Button type="submit" disabled={passwordBusy}>
                  {passwordBusy ? "Updating…" : "Update password"}
                </Button>
              </div>
            </PasswordForm>

            {passwordNotice && (
              <Subtle role="status" style={{ marginTop: 10, color: token.ink }}>
                {passwordNotice}
              </Subtle>
            )}
            {passwordError && (
              <ErrorText role="alert">{passwordError}</ErrorText>
            )}
          </Card>
        )}

        {/* Active Server-Side Sessions */}
        {!mfaRequired && (
          <Card>
            <CardHeader>
              <SectionTitle>Active sessions</SectionTitle>
              {sessions.length > 1 && (
                <Button
                  type="button"
                  variant="danger"
                  disabled={sessionsBusy}
                  onClick={handleRevokeOtherSessions}
                >
                  Revoke all other sessions
                </Button>
              )}
            </CardHeader>
            <Subtle>
              Sessions are stored server-side in Postgres with cookie caching
              disabled, so revoking a session takes effect immediately.
            </Subtle>

            {sessionsError && <ErrorText role="alert">{sessionsError}</ErrorText>}

            {sessionsLoading ? (
              <Subtle style={{ marginTop: 14 }}>Loading active sessions…</Subtle>
            ) : sessions.length === 0 ? (
              <Subtle style={{ marginTop: 14 }}>
                No active sessions found.
              </Subtle>
            ) : (
              <List>
                {sessions.map((s) => {
                  const isCurrent = s.id === currentSessionId;
                  return (
                    <ListItem key={s.id}>
                      <ItemMeta>
                        <strong>
                          {isCurrent ? "Current session" : "Active session"}
                          {s.ipAddress ? ` · ${s.ipAddress}` : ""}
                        </strong>
                        <span>
                          {summarizeUserAgent(s.userAgent)} · Signed in{" "}
                          {formatDateTime(s.createdAt)} · Expires{" "}
                          {formatDateTime(s.expiresAt)}
                        </span>
                      </ItemMeta>
                      {isCurrent ? (
                        <StatusPill active>Current</StatusPill>
                      ) : (
                        <Button
                          type="button"
                          variant="danger"
                          disabled={sessionsBusy}
                          onClick={() => handleRevokeSession(s.token)}
                        >
                          Revoke
                        </Button>
                      )}
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Card>
        )}
      </Stack>
    </Container>
  );
}
