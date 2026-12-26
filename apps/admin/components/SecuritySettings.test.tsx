import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  router: {
    push: vi.fn(),
    refresh: vi.fn(),
  },
  authClient: {
    twoFactor: {
      enable: vi.fn(),
      verifyTotp: vi.fn(),
      generateBackupCodes: vi.fn(),
      disable: vi.fn(),
    },
    passkey: {
      listUserPasskeys: vi.fn(),
      addPasskey: vi.fn(),
      deletePasskey: vi.fn(),
    },
    signIn: {
      passkey: vi.fn(),
    },
    listSessions: vi.fn(),
    revokeSession: vi.fn(),
    revokeOtherSessions: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => mocks.router,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: mocks.authClient,
}));

import { SecuritySettings } from "@/components/SecuritySettings";

const USER = {
  id: "u1",
  email: "founder@tailtelier.com",
  name: "Founder",
  twoFactorEnabled: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authClient.passkey.listUserPasskeys.mockResolvedValue({
    data: [],
    error: null,
  });
  mocks.authClient.listSessions.mockResolvedValue({
    data: [],
    error: null,
  });
  mocks.authClient.twoFactor.enable.mockResolvedValue({
    data: {
      totpURI:
        "otpauth://totp/Tailtelier%20Studio%20Admin:founder@tailtelier.com?secret=JBSWY3DPEHPK3PXP&issuer=Tailtelier%20Studio%20Admin",
      backupCodes: ["AAAAA-11111", "BBBBB-22222"],
    },
    error: null,
  });
  mocks.authClient.twoFactor.verifyTotp.mockResolvedValue({
    data: { token: "elevated_tok" },
    error: null,
  });
  mocks.authClient.passkey.addPasskey.mockResolvedValue({
    data: { id: "pk1", name: "MacBook Touch ID" },
    error: null,
  });
});

describe("SecuritySettings MFA enrollment flow", () => {
  it("keeps backup codes visible on /mfa-setup (does not call router.refresh) after TOTP verification", async () => {
    const user = userEvent.setup();
    render(
      <SecuritySettings
        user={USER}
        currentSessionId="sess_1"
        mfaRequired
        hasPasskeyInitial={false}
        hasCredentialAccount
        returnTo="/orders"
      />
    );

    await user.type(
      screen.getByLabelText("Current password"),
      "super-secure-password-123"
    );
    await user.click(
      screen.getByRole("button", { name: "Set up authenticator app" })
    );

    await waitFor(() => {
      expect(screen.getByText("AAAAA-11111")).toBeInTheDocument();
      expect(screen.getByText("BBBBB-22222")).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText("2. Enter the 6-digit code from your app"),
      "123456"
    );
    await user.click(screen.getByRole("button", { name: "Verify & enable" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Continue to Orders" })
      ).toBeInTheDocument();
    });

    // Backup codes remain visible and router.refresh() is NOT triggered so the
    // server component does not redirect away before the user copies them.
    expect(screen.getByText("AAAAA-11111")).toBeInTheDocument();
    expect(screen.getByText("BBBBB-22222")).toBeInTheDocument();
    expect(mocks.router.refresh).not.toHaveBeenCalled();
  });

  it("does not call router.refresh() on /mfa-setup after passkey registration", async () => {
    const user = userEvent.setup();
    render(
      <SecuritySettings
        user={USER}
        currentSessionId="sess_1"
        mfaRequired
        hasPasskeyInitial={false}
        hasCredentialAccount
        returnTo="/orders"
      />
    );

    await user.type(
      screen.getByLabelText("Passkey label (optional)"),
      "MacBook Touch ID"
    );
    await user.click(screen.getByRole("button", { name: "Register passkey" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Continue to Orders" })
      ).toBeInTheDocument();
    });

    expect(mocks.router.refresh).not.toHaveBeenCalled();
  });

  it("calls router.refresh() on /security (mfaRequired=false) after TOTP verification", async () => {
    const user = userEvent.setup();
    render(
      <SecuritySettings
        user={USER}
        currentSessionId="sess_1"
        mfaRequired={false}
        hasPasskeyInitial={true}
        hasCredentialAccount
      />
    );

    await user.type(
      screen.getByLabelText("Current password"),
      "super-secure-password-123"
    );
    await user.click(
      screen.getByRole("button", { name: "Set up authenticator app" })
    );

    await waitFor(() => {
      expect(
        screen.getByLabelText("2. Enter the 6-digit code from your app")
      ).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText("2. Enter the 6-digit code from your app"),
      "123456"
    );
    await user.click(screen.getByRole("button", { name: "Verify & enable" }));

    await waitFor(() => {
      expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
    });
  });
});
