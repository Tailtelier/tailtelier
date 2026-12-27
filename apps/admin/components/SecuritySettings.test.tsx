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
    changePassword: vi.fn(),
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
  mocks.authClient.changePassword.mockResolvedValue({
    data: { token: "rotated_tok", user: USER },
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

describe("SecuritySettings change password flow", () => {
  it("hides the Password card on /mfa-setup and for accounts without a credential password", () => {
    const { rerender } = render(
      <SecuritySettings
        user={USER}
        currentSessionId="sess_1"
        mfaRequired
        hasPasskeyInitial={false}
        hasCredentialAccount
      />
    );
    expect(
      screen.queryByRole("heading", { name: "Password" })
    ).not.toBeInTheDocument();

    rerender(
      <SecuritySettings
        user={USER}
        currentSessionId="sess_1"
        mfaRequired={false}
        hasPasskeyInitial
        hasCredentialAccount={false}
      />
    );
    expect(
      screen.queryByRole("heading", { name: "Password" })
    ).not.toBeInTheDocument();
  });

  it("validates mismatched passwords client-side without calling changePassword", async () => {
    const user = userEvent.setup();
    render(
      <SecuritySettings
        user={{ ...USER, twoFactorEnabled: true }}
        currentSessionId="sess_1"
        mfaRequired={false}
        hasPasskeyInitial
        hasCredentialAccount
      />
    );

    await user.type(
      screen.getByLabelText("Current account password"),
      "current-password-123"
    );
    await user.type(
      screen.getByLabelText("New password"),
      "brand-new-password-456"
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "different-password-789"
    );
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "New passwords do not match."
    );
    expect(mocks.authClient.changePassword).not.toHaveBeenCalled();
  });

  it("submits changePassword with revokeOtherSessions=true, clears fields, and reloads sessions", async () => {
    const user = userEvent.setup();
    render(
      <SecuritySettings
        user={{ ...USER, twoFactorEnabled: true }}
        currentSessionId="sess_1"
        mfaRequired={false}
        hasPasskeyInitial
        hasCredentialAccount
      />
    );

    const currentInput = screen.getByLabelText("Current account password");
    const newInput = screen.getByLabelText("New password");
    const confirmInput = screen.getByLabelText("Confirm new password");

    await user.type(currentInput, "current-password-123");
    await user.type(newInput, "brand-new-password-456");
    await user.type(confirmInput, "brand-new-password-456");
    await user.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => {
      expect(mocks.authClient.changePassword).toHaveBeenCalledWith({
        currentPassword: "current-password-123",
        newPassword: "brand-new-password-456",
        revokeOtherSessions: true,
      });
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Password updated and all other sessions signed out."
      );
    });
    expect(currentInput).toHaveValue("");
    expect(newInput).toHaveValue("");
    expect(confirmInput).toHaveValue("");
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });

  it("displays an error alert when changePassword fails", async () => {
    const user = userEvent.setup();
    mocks.authClient.changePassword.mockResolvedValueOnce({
      data: null,
      error: { message: "Invalid password", status: 400 },
    });

    render(
      <SecuritySettings
        user={{ ...USER, twoFactorEnabled: true }}
        currentSessionId="sess_1"
        mfaRequired={false}
        hasPasskeyInitial
        hasCredentialAccount
      />
    );

    await user.type(
      screen.getByLabelText("Current account password"),
      "wrong-password-123"
    );
    await user.type(
      screen.getByLabelText("New password"),
      "brand-new-password-456"
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "brand-new-password-456"
    );
    await user.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Invalid password");
    });
    expect(mocks.router.refresh).not.toHaveBeenCalled();
  });
});
