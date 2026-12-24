import { describe, it, expect, vi } from "vitest";

// stripe-webhook reads the validated `env` object; mock it with a mutable
// holder so each case can set NEXT_PUBLIC_SITE_URL / STRIPE_WEBHOOK_SECRET.
const mock = vi.hoisted(() => ({
  env: {
    NEXT_PUBLIC_SITE_URL: undefined as string | undefined,
    STRIPE_WEBHOOK_SECRET: undefined as string | undefined,
  },
}));

vi.mock("@/lib/env", () => mock);

// Load a *fresh* copy of the module so module-level runtime state (the captured
// webhook secret) resets between cases.
async function load(env: {
  NEXT_PUBLIC_SITE_URL?: string;
  STRIPE_WEBHOOK_SECRET?: string;
}) {
  mock.env.NEXT_PUBLIC_SITE_URL = env.NEXT_PUBLIC_SITE_URL;
  mock.env.STRIPE_WEBHOOK_SECRET = env.STRIPE_WEBHOOK_SECRET;
  vi.resetModules();
  return import("@/lib/stripe-webhook");
}

describe("getPublicBaseUrl", () => {
  it("returns a public https URL unchanged", async () => {
    const { getPublicBaseUrl } = await load({
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
    });
    expect(getPublicBaseUrl()).toBe("https://tailtelier.com");
  });

  it("strips a trailing slash", async () => {
    const { getPublicBaseUrl } = await load({
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com/",
    });
    expect(getPublicBaseUrl()).toBe("https://tailtelier.com");
  });

  it("returns null when no site URL is set", async () => {
    const { getPublicBaseUrl } = await load({});
    expect(getPublicBaseUrl()).toBeNull();
  });

  it.each([
    "https://localhost",
    "https://127.0.0.1",
    "https://myhost.local",
    "http://tailtelier.com",
  ])("returns null for a non-public/non-https URL (%s)", async (url) => {
    const { getPublicBaseUrl } = await load({ NEXT_PUBLIC_SITE_URL: url });
    expect(getPublicBaseUrl()).toBeNull();
  });
});

describe("webhook secret", () => {
  it("prefers the env secret", async () => {
    const { getWebhookSecret } = await load({
      STRIPE_WEBHOOK_SECRET: "whsec_from_env",
    });
    expect(getWebhookSecret()).toBe("whsec_from_env");
  });

  it("falls back to a runtime-captured secret when env is unset", async () => {
    const { getWebhookSecret, setRuntimeWebhookSecret } = await load({});
    expect(getWebhookSecret()).toBeNull();
    setRuntimeWebhookSecret("whsec_runtime");
    expect(getWebhookSecret()).toBe("whsec_runtime");
  });

  it("lets the env secret win over a runtime one", async () => {
    const { getWebhookSecret, setRuntimeWebhookSecret } = await load({
      STRIPE_WEBHOOK_SECRET: "whsec_from_env",
    });
    setRuntimeWebhookSecret("whsec_runtime");
    expect(getWebhookSecret()).toBe("whsec_from_env");
  });
});

describe("ensureWebhookEndpoint", () => {
  it("returns early without calling Stripe when STRIPE_WEBHOOK_SECRET is already set", async () => {
    const { ensureWebhookEndpoint } = await load({
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
      STRIPE_WEBHOOK_SECRET: "whsec_from_env",
    });
    const list = vi.fn();
    const create = vi.fn();
    const stripe = {
      webhookEndpoints: { list, create },
    } as unknown as Parameters<typeof ensureWebhookEndpoint>[0];

    await ensureWebhookEndpoint(stripe);

    expect(list).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });
});
