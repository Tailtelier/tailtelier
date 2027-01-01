import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  routerPush: vi.fn(),
  routerRefresh: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/orders",
  useRouter: () => ({
    push: mocks.routerPush,
    refresh: mocks.routerRefresh,
  }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({ data: null }),
    signOut: mocks.signOut,
  },
}));

import { AdminTopBar } from "./AdminTopBar";

beforeEach(() => {
  mocks.routerPush.mockReset();
  mocks.routerRefresh.mockReset();
  mocks.signOut.mockReset();
});

describe("AdminTopBar", () => {
  it("renders a sticky top header bar with admin navigation links", () => {
    render(<AdminTopBar userEmail="tony@tailtelier.com" />);

    const banner = screen.getByRole("banner");
    const styles = window.getComputedStyle(banner);

    expect(styles.position).toBe("sticky");
    expect(styles.top).toBe("0px");
    expect(styles.zIndex).toBe("50");

    expect(screen.getByRole("link", { name: "Orders" })).toHaveAttribute(
      "href",
      "/orders"
    );
    expect(screen.getByRole("link", { name: "Chat greeting" })).toHaveAttribute(
      "href",
      "/greeting"
    );
    expect(screen.getByRole("link", { name: "Audit" })).toHaveAttribute(
      "href",
      "/audit"
    );
    expect(screen.getByRole("link", { name: "Security" })).toHaveAttribute(
      "href",
      "/security"
    );
    expect(screen.getByText("tony@tailtelier.com")).toBeInTheDocument();
  });

  it("hides navigation links while MFA setup is pending", () => {
    render(<AdminTopBar userEmail="tony@tailtelier.com" mfaPending />);

    expect(screen.queryByRole("link", { name: "Orders" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Chat greeting" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Audit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Security" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
});
