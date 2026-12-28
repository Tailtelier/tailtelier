// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";

const SECRET = "whsec_test_secret";
const BRANCH_A = "tailtelier-git-a-tailtelier.vercel.app";
const BRANCH_B = "tailtelier-git-b-tailtelier.vercel.app";

const mocks = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  record: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@tailtelier/shared/db/orders", () => ({
  recordOrderFromSession: mocks.record,
}));

import { POST } from "./route";

// Signed for real: every sandbox endpoint receives a validly signed copy of
// every event, so a valid signature is the starting point of each case.
function deliver(metadata: Record<string, string> = {}, secret = SECRET) {
  const payload = JSON.stringify({
    id: "evt_1",
    object: "event",
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_1", metadata } },
  });
  const signature = new Stripe("sk_test_x").webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  return POST(
    new Request("https://x.test/api/webhooks/stripe", {
      method: "POST",
      headers: { "stripe-signature": signature },
      body: payload,
    })
  );
}

function setEnv(env: Record<string, string>) {
  for (const key of Object.keys(mocks.env)) delete mocks.env[key];
  Object.assign(mocks.env, {
    STRIPE_SECRET_KEY: "sk_test_x",
    STRIPE_WEBHOOK_SECRET: SECRET,
    ...env,
  });
}

const previewA = {
  VERCEL_ENV: "preview",
  VERCEL_BRANCH_URL: BRANCH_A,
  DATABASE_URL: "postgresql://u:p@ep-a-1-pooler.us-west-2.aws.neon.tech/db",
  PREVIEW_DATABASE_ENDPOINT_ID: "ep-a-1",
};

beforeEach(() => {
  mocks.record.mockReset();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("Stripe webhook in a Preview", () => {
  it("records a session this Preview created", async () => {
    setEnv(previewA);
    const res = await deliver({ preview_deployment: BRANCH_A });
    expect(res.status).toBe(200);
    expect(mocks.record).toHaveBeenCalledWith(expect.anything(), "cs_test_1");
  });

  it.each([
    ["another Preview's", { preview_deployment: BRANCH_B }],
    ["an unstamped", {}],
  ])("acknowledges but ignores %s session", async (_name, metadata) => {
    setEnv(previewA);
    const res = await deliver(metadata as Record<string, string>);
    expect(res.status).toBe(200);
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("asks Stripe to retry instead of writing to the wrong database", async () => {
    setEnv({ ...previewA, PREVIEW_DATABASE_ENDPOINT_ID: "ep-other-2" });
    const res = await deliver({ preview_deployment: BRANCH_A });
    expect(res.status).toBe(503);
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("asks Stripe to retry while the database is unverified", async () => {
    setEnv({ ...previewA, PREVIEW_DATABASE_ENDPOINT_ID: "" });
    const res = await deliver({ preview_deployment: BRANCH_A });
    expect(res.status).toBe(503);
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("accepts nothing when it can't identify itself", async () => {
    setEnv({ PREVIEW_DATABASE_ENDPOINT_ID: "ep-a-1" });
    await deliver({ preview_deployment: BRANCH_A });
    await deliver();
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("rejects an event signed with another endpoint's secret", async () => {
    setEnv(previewA);
    const res = await deliver({ preview_deployment: BRANCH_A }, "whsec_other");
    expect(res.status).toBe(400);
    expect(mocks.record).not.toHaveBeenCalled();
  });
});

describe("Stripe webhook in Production", () => {
  const production = {
    VERCEL_ENV: "production",
    VERCEL_BRANCH_URL: "tailtelier-git-main-tailtelier.vercel.app",
    DATABASE_URL: "postgresql://u:p@ep-prod-9-pooler.us-west-2.aws.neon.tech/db",
  };

  it("records its own sessions as before", async () => {
    setEnv(production);
    expect((await deliver()).status).toBe(200);
    expect(mocks.record).toHaveBeenCalledOnce();
  });

  it("ignores Preview sessions, even from a shared Stripe account", async () => {
    setEnv(production);
    expect((await deliver({ preview_deployment: BRANCH_A })).status).toBe(200);
    expect(mocks.record).not.toHaveBeenCalled();
  });
});
