import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  router: {
    push: vi.fn(),
    refresh: vi.fn(),
  },
  authClient: {
    signIn: {
      email: vi.fn(),
      passkey: vi.fn(),
      social: vi.fn(),
    },
    twoFactor: {
      verifyTotp: vi.fn(),
      verifyBackupCode: vi.fn(),
    },
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => mocks.router,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: mocks.authClient,
}));

import { LoginForm } from "@/components/LoginForm";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authClient.requestPasswordReset.mockResolvedValue({
    data: { status: true },
    error: null,
  });
  mocks.authClient.resetPassword.mockResolvedValue({
    data: { status: true },
    error: null,
  });
  window.history.replaceState(null, "", "/");
});

describe("LoginForm forgot-password flow", () => {
  it("hides Forgot password? when emailResetEnabled is false", () => {
    render(
      <LoginForm
        from="/orders"
        googleEnabled={false}
        emailResetEnabled={false}
        authConfigured
      />
    );

    expect(
      screen.queryByRole("button", { name: "Forgot password?" })
    ).not.toBeInTheDocument();
  });

  it("requests a password reset link and displays a generic confirmation banner", async () => {
    const user = userEvent.setup();
    render(
      <LoginForm
        from="/orders"
        googleEnabled={false}
        emailResetEnabled
        authConfigured
      />
    );

    await user.type(
      screen.getByLabelText("Email"),
      "  Founder@Tailtelier.com "
    );
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));

    const resetEmailInput = screen.getByLabelText("Email");
    expect(resetEmailInput).toHaveValue("Founder@Tailtelier.com");

    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    await waitFor(() => {
      expect(mocks.authClient.requestPasswordReset).toHaveBeenCalledWith({
        email: "founder@tailtelier.com",
        redirectTo: "/reset-password",
      });
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "If that email is registered and authorized, a password reset link has been sent."
    );
  });

  it("displays initialNotice banner after returning from a password reset", () => {
    render(
      <LoginForm
        from="/orders"
        googleEnabled={false}
        emailResetEnabled
        authConfigured
        initialNotice="Password updated. Sign in with your new password."
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Password updated. Sign in with your new password."
    );
  });
});

describe("ResetPasswordForm", () => {
  it("shows invalid/expired state when token is missing or Better Auth reported INVALID_TOKEN", () => {
    const { rerender } = render(
      <ResetPasswordForm
        token={null}
        initialError={null}
        authConfigured
        emailResetEnabled
      />
    );

    expect(
      screen.getByText("This password reset link is invalid or has expired.")
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();

    rerender(
      <ResetPasswordForm
        token="tok_123"
        initialError="INVALID_TOKEN"
        authConfigured
        emailResetEnabled
      />
    );
    expect(
      screen.getByText("This password reset link is invalid or has expired.")
    ).toBeInTheDocument();
  });

  it("strips ?token= from window.location, validates passwords, and redirects to /login?reset=success", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/reset-password?token=tok_secret");

    render(
      <ResetPasswordForm
        token="tok_secret"
        initialError={null}
        authConfigured
        emailResetEnabled
      />
    );

    expect(window.location.pathname).toBe("/reset-password");
    expect(window.location.search).toBe("");

    await user.type(
      screen.getByLabelText("New password"),
      "brand-new-password-456"
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "mismatch-password-789"
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Passwords do not match."
    );
    expect(mocks.authClient.resetPassword).not.toHaveBeenCalled();

    const confirmInput = screen.getByLabelText("Confirm new password");
    await user.clear(confirmInput);
    await user.type(confirmInput, "brand-new-password-456");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    await waitFor(() => {
      expect(mocks.authClient.resetPassword).toHaveBeenCalledWith({
        token: "tok_secret",
        newPassword: "brand-new-password-456",
      });
    });
    expect(mocks.router.push).toHaveBeenCalledWith("/login?reset=success");
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });

  it("renders a clear error when Better Auth rejects an expired token on submit", async () => {
    const user = userEvent.setup();
    mocks.authClient.resetPassword.mockResolvedValueOnce({
      data: null,
      error: { code: "INVALID_TOKEN", message: "Invalid token", status: 400 },
    });

    render(
      <ResetPasswordForm
        token="tok_expired"
        initialError={null}
        authConfigured
        emailResetEnabled
      />
    );

    await user.type(
      screen.getByLabelText("New password"),
      "brand-new-password-456"
    );
    await user.type(
      screen.getByLabelText("Confirm new password"),
      "brand-new-password-456"
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "This password reset link is invalid or has expired."
      );
    });
    expect(mocks.router.push).not.toHaveBeenCalled();
  });
});
