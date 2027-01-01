import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  listAuditLogsQuery: vi.fn(),
  routerPush: vi.fn(),
  routerRefresh: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/audit",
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

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    admin: {
      listAuditLogs: {
        query: mocks.listAuditLogsQuery,
      },
    },
  },
}));

import { AdminAuditClient } from "./AdminAuditClient";

beforeEach(() => {
  mocks.listAuditLogsQuery.mockReset();
  mocks.listAuditLogsQuery.mockResolvedValue({
    logs: [
      {
        id: "audit-1",
        actorEmail: "tony@tailtelier.com",
        action: "status_updated",
        orderId: "8f4e2c1a-9b7d-4e3f-a1c2-5d6e7f8a9b0c",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "pending" },
          after: { status: "confirmed" },
        },
        ipAddress: "203.0.113.42",
        createdAt: "2026-12-27T05:15:12.345Z",
      },
    ],
    total: 25,
    page: 0,
    pageSize: 20,
    pageCount: 2,
  });
});

describe("AdminAuditClient", () => {
  it("loads audit logs, filters by action, and paginates", async () => {
    const user = userEvent.setup();
    render(<AdminAuditClient userEmail="tony@tailtelier.com" />);

    await waitFor(() => {
      expect(screen.getByText("TT-7K3P9QM")).toBeInTheDocument();
    });
    expect(screen.getByText("1–1 of 25")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Audit" })).toHaveAttribute(
      "href",
      "/audit"
    );

    // Filter by Refund issued
    await user.click(screen.getByRole("button", { name: "Refund issued" }));
    await waitFor(() => {
      expect(mocks.listAuditLogsQuery).toHaveBeenLastCalledWith({
        action: "refund_issued",
        page: 0,
        pageSize: 20,
      });
    });

    // Advance to next page
    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(mocks.listAuditLogsQuery).toHaveBeenLastCalledWith({
        action: "refund_issued",
        page: 1,
        pageSize: 20,
      });
    });
  });

  it("debounces search input and forwards trimmed query", async () => {
    const user = userEvent.setup();
    render(<AdminAuditClient userEmail="tony@tailtelier.com" />);

    await waitFor(() => {
      expect(screen.getByText("TT-7K3P9QM")).toBeInTheDocument();
    });

    const input = screen.getByRole("searchbox");
    await user.type(input, "TT-7K3P9QM");

    await waitFor(
      () => {
        expect(mocks.listAuditLogsQuery).toHaveBeenLastCalledWith({
          search: "TT-7K3P9QM",
          page: 0,
          pageSize: 20,
        });
      },
      { timeout: 1500 }
    );
  });

  it("shows an error message when loading fails", async () => {
    mocks.listAuditLogsQuery.mockRejectedValue(new Error("network down"));
    render(<AdminAuditClient userEmail="tony@tailtelier.com" />);

    await waitFor(() => {
      expect(
        screen.getByText("Could not load audit logs.")
      ).toBeInTheDocument();
    });
  });
});
