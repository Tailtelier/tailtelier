import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactElement } from "react";

const mocks = vi.hoisted(() => ({
  headers: vi.fn<() => Promise<Headers>>(),
}));

vi.mock("next/headers", () => ({
  headers: mocks.headers,
}));

vi.mock("@/app/fonts", () => ({
  fontVariables: "mock-fonts",
}));

import RootLayout, { dynamic, metadata } from "@/app/layout";
import { EmotionRegistry } from "@tailtelier/shared/ui/EmotionRegistry";

beforeEach(() => {
  mocks.headers.mockReset();
});

describe("admin root layout", () => {
  it("forces dynamic rendering so admin pages are never statically prerendered", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("instructs crawlers not to index, follow, or archive admin pages", () => {
    expect(metadata.robots).toEqual({
      index: false,
      follow: false,
      noarchive: true,
    });
  });

  it("passes the request x-nonce header through to EmotionRegistry", async () => {
    mocks.headers.mockResolvedValue(new Headers({ "x-nonce": "nonce-xyz" }));

    const htmlEl = (await RootLayout({
      children: null,
    })) as ReactElement<{ children: ReactElement<{ children: ReactElement }> }>;
    const bodyEl = htmlEl.props.children;
    const registryEl = bodyEl.props.children as ReactElement<{
      nonce?: string;
    }>;

    expect(registryEl.type).toBe(EmotionRegistry);
    expect(registryEl.props.nonce).toBe("nonce-xyz");
  });
});
