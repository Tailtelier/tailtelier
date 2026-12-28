// @vitest-environment node
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { WEBHOOK_EVENTS, WEBHOOK_PATH } from "@/lib/stripe-webhook";

// Runs scripts/preview-webhooks.mjs against an in-memory Stripe, Vercel, Neon
// and GitHub, so whole lifecycles can be asserted on the resulting state.

/* eslint-disable @typescript-eslint/no-explicit-any */
let cli: any;
beforeAll(async () => {
  const file = path.resolve(__dirname, "../../../scripts/preview-webhooks.mjs");
  cli = await import(pathToFileURL(file).href);
});

const BRANCH = "feat/x";
const HOST = "tailtelier-git-feat-x-tailtelier.vercel.app";
const CONFIG = {
  STRIPE_SANDBOX_SECRET_KEY: "sk_test_1",
  VERCEL_TOKEN: "vt",
  VERCEL_TEAM_ID: "team_1",
  VERCEL_PROJECT_ID: "prj_1",
  NEON_API_KEY: "nk",
  NEON_PROJECT_ID: "np",
  GITHUB_TOKEN: "gh",
  GITHUB_REPOSITORY: "acme/shop",
};
const PROTECTED = {
  ssoProtection: { deploymentType: "preview" },
  protectionBypass: { byp4ss: { scope: "automation-bypass", isEnvVar: true } },
};

function makeWorld() {
  const w = {
    clock: 1000,
    nextId: 1,
    redeployState: "READY",
    openPulls: [BRANCH] as string[],
    project: {
      id: "prj_1",
      name: "tailtelier",
      link: { productionBranch: "main" },
      ...PROTECTED,
    } as any,
    endpoints: [
      // Production-like endpoint that nothing here may touch.
      { id: "we_prod", url: `https://tailtelier.com${WEBHOOK_PATH}`, metadata: {} },
    ] as any[],
    envs: [
      { id: "e1", key: "STRIPE_WEBHOOK_SECRET", target: ["production"] },
      { id: "e2", key: "DATABASE_URL", target: ["production", "preview"] },
      { id: "e3", key: "BLOB_READ_WRITE_TOKEN", target: ["production", "preview"] },
      { id: "e4", key: "STRIPE_WEBHOOK_SECRET", target: ["preview"] },
    ] as any[],
    deployments: [
      {
        uid: "dpl_1",
        created: 500,
        readyState: "READY",
        meta: { githubCommitSha: "sha1", branchAlias: HOST },
      },
    ] as any[],
    neonBranches: [
      { id: "br_main", name: "production", default: true },
      { id: "br_x", name: `preview/${BRANCH}` },
    ] as any[],
    neonEndpoint: "ep-x-1",
    log: [] as string[],
    probe: { status: 400, body: { error: "Missing signature." } } as any,
    writes: [] as string[],
  };

  const fetch = async (input: string, init: any = {}) => {
    const url = new URL(input);
    const method = init.method ?? "GET";
    const reply = (body: any, status = 200) =>
      new Response(JSON.stringify(body), { status });
    // The reachability probe is an unsigned POST, not a change.
    if (method !== "GET" && url.host !== HOST)
      w.writes.push(`${method} ${url.host}${url.pathname}`);
    const tail = url.pathname.split("/").at(-1)!;

    if (url.host === "api.stripe.com") {
      if (method === "GET") return reply({ data: w.endpoints, has_more: false });
      if (method === "DELETE") {
        w.endpoints = w.endpoints.filter((e) => e.id !== tail);
        return reply({ deleted: true });
      }
      const p = init.body as URLSearchParams;
      const fields = {
        url: p.get("url"),
        enabled_events: [p.get("enabled_events[0]")],
        status: "enabled",
      };
      if (tail !== "webhook_endpoints") {
        Object.assign(w.endpoints.find((e) => e.id === tail), fields);
        return reply({});
      }
      const endpoint = {
        id: `we_${w.nextId++}`,
        ...fields,
        metadata: {
          managed_by: p.get("metadata[managed_by]"),
          vercel_project: p.get("metadata[vercel_project]"),
          git_branch: p.get("metadata[git_branch]"),
        },
      };
      w.endpoints.push(endpoint);
      return reply({ ...endpoint, secret: `whsec_${endpoint.id}` });
    }

    if (url.host === "api.vercel.com") {
      if (tail === "env" && method === "GET") return reply({ envs: w.envs });
      if (tail === "env" && method === "POST") {
        for (const v of JSON.parse(init.body)) {
          w.envs = w.envs.filter(
            (e) => !(e.key === v.key && e.gitBranch === v.gitBranch)
          );
          w.envs.push({ ...v, id: `env_${w.nextId++}`, updatedAt: ++w.clock });
        }
        return reply({ created: [], failed: [] }, 201);
      }
      if (tail === "env") {
        const { ids } = JSON.parse(init.body);
        w.envs = w.envs.filter((e) => !ids.includes(e.id));
        return reply({ deleted: ids.length });
      }
      if (url.pathname === "/v7/deployments")
        return reply({ deployments: w.deployments });
      if (url.pathname === "/v13/deployments") {
        const { gitSource, deploymentId } = JSON.parse(init.body);
        expect(deploymentId).toBeUndefined(); // would inherit old variables
        const uid = `dpl_r${w.nextId++}`;
        w.deployments.push({
          uid,
          created: ++w.clock,
          readyState: w.redeployState,
          meta: { githubCommitSha: gitSource.sha, branchAlias: HOST },
        });
        return reply({ id: uid });
      }
      if (url.pathname.startsWith("/v13/"))
        return reply(w.deployments.find((d) => d.uid === tail));
      return reply(w.project);
    }

    if (url.host === "console.neon.tech")
      return tail === "endpoints"
        ? reply({ endpoints: [{ id: w.neonEndpoint, type: "read_write" }] })
        : reply({ branches: w.neonBranches });

    if (url.host === "api.github.com") {
      const head = url.searchParams.get("head")!.split(":")[1];
      return reply(w.openPulls.includes(head) ? [{ number: 1 }] : []);
    }

    if (url.host === HOST) return reply(w.probe.body, w.probe.status);
    throw new Error(`Unexpected request: ${method} ${input}`);
  };

  const manager = cli.createManager(cli.readConfig(CONFIG), {
    fetch,
    sleep: async (ms: number) => void (w.clock += ms),
    now: () => w.clock,
    log: (line: string) => w.log.push(line),
    mask: () => {},
  });
  return Object.assign(w, { manager });
}

let world: ReturnType<typeof makeWorld>;
beforeEach(() => {
  world = makeWorld();
});

const managed = () => world.endpoints.filter((e) => e.metadata.managed_by);
const branchVars = () => world.envs.filter((e) => e.gitBranch);
const untouched = () => [
  world.endpoints.filter((e) => !e.metadata.managed_by),
  world.envs.filter((e) => !e.gitBranch),
];

describe("readConfig", () => {
  it.each(["sk_live_1", "rk_live_1", "nonsense"])("refuses %s", (key) => {
    expect(() =>
      cli.readConfig({ ...CONFIG, STRIPE_SANDBOX_SECRET_KEY: key })
    ).toThrow(/sandbox/);
  });

  it("matches the events and path the storefront handles", () => {
    expect(cli.WEBHOOK_EVENTS).toEqual(WEBHOOK_EVENTS);
    expect(cli.WEBHOOK_PATH).toBe(WEBHOOK_PATH);
  });
});

describe("provision", () => {
  it("creates one endpoint, branch-only variables and a fresh deployment", async () => {
    const before = structuredClone(untouched());
    await world.manager.provision(BRANCH, "sha1");

    expect(managed()).toHaveLength(1);
    expect(managed()[0].url).toBe(
      `https://${HOST}${WEBHOOK_PATH}?x-vercel-protection-bypass=byp4ss`
    );
    const vars = Object.fromEntries(branchVars().map((v) => [v.key, v]));
    expect(vars.STRIPE_WEBHOOK_SECRET.value).toBe(`whsec_${managed()[0].id}`);
    expect(vars.PREVIEW_DATABASE_ENDPOINT_ID.value).toBe("ep-x-1");
    for (const v of branchVars()) {
      expect(v.target).toEqual(["preview"]);
      expect(v.gitBranch).toBe(BRANCH);
    }
    expect(world.deployments).toHaveLength(2);
    expect(untouched()).toEqual(before);
    expect(world.log.join()).not.toMatch(/byp4ss|whsec_/);
  });

  it("changes nothing on later pushes", async () => {
    await world.manager.provision(BRANCH, "sha1");
    world.deployments.push({
      uid: "dpl_2",
      created: ++world.clock,
      readyState: "READY",
      meta: { githubCommitSha: "sha2", branchAlias: HOST },
    });
    world.writes.length = 0;
    await world.manager.provision(BRANCH, "sha2");
    expect(world.writes).toEqual([]);
  });

  it("replaces an endpoint whose signing secret was never stored", async () => {
    await world.manager.provision(BRANCH, "sha1");
    const old = managed()[0].id;
    world.envs = world.envs.filter(
      (e) => !(e.gitBranch && e.key === "STRIPE_WEBHOOK_SECRET")
    );
    await world.manager.provision(BRANCH, "sha1");
    expect(managed()).toHaveLength(1);
    expect(managed()[0].id).not.toBe(old);
  });

  it("removes duplicate endpoints", async () => {
    await world.manager.provision(BRANCH, "sha1");
    const [keep] = managed();
    world.endpoints.push({ ...keep, id: "we_dup" });
    await world.manager.provision(BRANCH, "sha1");
    expect(managed().map((e) => e.id)).toEqual([keep.id]);
  });

  it("updates the URL in place when the bypass secret rotates", async () => {
    await world.manager.provision(BRANCH, "sha1");
    const { id } = managed()[0];
    world.project.protectionBypass = {
      n3w: { scope: "automation-bypass", isEnvVar: true },
    };
    await world.manager.provision(BRANCH, "sha1");
    expect(managed()[0]).toMatchObject({
      id,
      url: expect.stringContaining("bypass=n3w"),
    });
    expect(world.deployments).toHaveLength(2);
  });

  it("finishes a run that died before redeploying", async () => {
    world.redeployState = "ERROR";
    await expect(world.manager.provision(BRANCH, "sha1")).rejects.toThrow(/ERROR/);
    world.redeployState = "READY";
    await world.manager.provision(BRANCH, "sha1");
    expect(managed()).toHaveLength(1);
    expect(world.deployments.at(-1).readyState).toBe("READY");
    expect(world.deployments).toHaveLength(3);
  });

  it("leaves the bypass out when Previews are unprotected", async () => {
    world.project.ssoProtection = null;
    await world.manager.provision(BRANCH, "sha1");
    expect(managed()[0].url).toBe(`https://${HOST}${WEBHOOK_PATH}`);
  });

  it.each<[string, () => void, RegExp]>([
    ["has no bypass secret", () => (world.project.protectionBypass = {}), /Bypass/],
    ["has no Neon branch", () => world.neonBranches.pop(), /No Neon branch/],
  ])("creates nothing when the project %s", async (_name, breakIt, message) => {
    breakIt();
    await expect(world.manager.provision(BRANCH, "sha1")).rejects.toThrow(message);
    expect(world.writes).toEqual([]);
  });

  it("does nothing when the branch has no storefront Preview", async () => {
    world.deployments[0].readyState = "CANCELED";
    await world.manager.provision(BRANCH, "sha1");
    expect(world.writes).toEqual([]);
  });

  it("refuses the production branch", async () => {
    await expect(world.manager.provision("main", "sha1")).rejects.toThrow(
      /production branch/
    );
    expect(world.writes).toEqual([]);
  });

  it("fails when Deployment Protection still blocks the route", async () => {
    world.probe = { status: 302, body: {} };
    await expect(world.manager.provision(BRANCH, "sha1")).rejects.toThrow(/302/);
  });
});

describe("cleanup and sweep", () => {
  it("removes only this branch's endpoint and variables", async () => {
    const before = structuredClone(untouched());
    await world.manager.provision(BRANCH, "sha1");
    const other = { managed_by: managed()[0].metadata.managed_by };
    world.endpoints.push({
      id: "we_other",
      metadata: { ...other, vercel_project: "prj_1", git_branch: "feat/y" },
    });
    world.openPulls = ["feat/y"];

    await world.manager.cleanup(BRANCH);
    expect(managed().map((e) => e.id)).toEqual(["we_other"]);
    expect(branchVars()).toEqual([]);
    expect(untouched()).toEqual(before);
    await world.manager.cleanup(BRANCH); // safe to repeat
  });

  it("keeps everything while another PR from the branch is open", async () => {
    await world.manager.provision(BRANCH, "sha1");
    await world.manager.cleanup(BRANCH);
    expect(managed()).toHaveLength(1);
    expect(branchVars()).toHaveLength(2);
  });

  it("sweeps branches whose pull request is gone and keeps the rest", async () => {
    await world.manager.provision(BRANCH, "sha1");
    world.envs.push({
      id: "orphan",
      key: "STRIPE_WEBHOOK_SECRET",
      target: ["preview"],
      gitBranch: "feat/gone",
      comment: "tailtelier-preview-webhooks: we_gone",
    });
    await world.manager.sweep();
    expect(managed()).toHaveLength(1);
    expect(branchVars().map((v) => v.gitBranch)).toEqual([BRANCH, BRANCH]);
  });
});
