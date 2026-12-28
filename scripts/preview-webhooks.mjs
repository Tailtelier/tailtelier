// Manages one Stripe sandbox webhook endpoint per Vercel Preview branch.
// Run by .github/workflows/preview-webhooks.yml; see docs/preview-webhooks.md.
//
//   node scripts/preview-webhooks.mjs provision   # needs GIT_BRANCH, GIT_SHA
//   node scripts/preview-webhooks.mjs cleanup     # needs GIT_BRANCH
//   node scripts/preview-webhooks.mjs sweep       # every branch without an open PR
//
// Dependency-free on purpose: the job holds privileged tokens, so it runs
// without installing any packages.
//
// Safety rules, enforced here rather than left to configuration:
// - only a Stripe test/sandbox key is accepted;
// - only Stripe endpoints carrying our metadata are ever changed or deleted;
// - only the two variables in MANAGED_KEYS, scoped to exactly one Git branch
//   with target ["preview"], are ever written or deleted.
import { pathToFileURL } from "node:url";

export const WEBHOOK_PATH = "/api/webhooks/stripe";
// Keep in sync with WEBHOOK_EVENTS in apps/storefront/lib/stripe-webhook.ts
// (asserted by a unit test).
export const WEBHOOK_EVENTS = ["checkout.session.completed"];

const MANAGED_BY = "tailtelier-preview-webhooks";
const SECRET_KEY = "STRIPE_WEBHOOK_SECRET";
const DATABASE_KEY = "PREVIEW_DATABASE_ENDPOINT_ID";
const MANAGED_KEYS = [SECRET_KEY, DATABASE_KEY];

const POLL_MS = 10_000;
const APPEAR_TIMEOUT_MS = 3 * 60_000;
const BUILD_TIMEOUT_MS = 12 * 60_000;
const SETTLED = new Set(["READY", "ERROR", "CANCELED", "BLOCKED", "DELETED"]);

const REQUIRED = [
  "STRIPE_SANDBOX_SECRET_KEY",
  "VERCEL_TOKEN",
  "VERCEL_TEAM_ID",
  "VERCEL_PROJECT_ID",
  "NEON_API_KEY",
  "NEON_PROJECT_ID",
  "GITHUB_TOKEN",
  "GITHUB_REPOSITORY",
];

export function readConfig(source) {
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) throw new Error(`Missing: ${missing.join(", ")}`);
  if (!/^(sk|rk)_test_/.test(source.STRIPE_SANDBOX_SECRET_KEY)) {
    throw new Error(
      "STRIPE_SANDBOX_SECRET_KEY must be a sandbox/test key — refusing to run."
    );
  }
  return source;
}

export function createManager(config, deps = {}) {
  const {
    fetch = globalThis.fetch,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now = Date.now,
    log = console.log,
    // GitHub redacts the value from all later output. Actions logs are public.
    mask = (value) => {
      if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${value}`);
    },
  } = deps;

  // --- HTTP -----------------------------------------------------------------

  async function request(service, url, { token, headers, ...init }) {
    const method = init.method ?? "GET";
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(url, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, ...headers },
      });
      if (res.ok) return res.status === 204 ? null : res.json();
      // Only reads are retried; repeating a create could duplicate it.
      const transient = res.status === 429 || res.status >= 500;
      if (method === "GET" && transient && attempt < 4) {
        await sleep(attempt * 2000);
        continue;
      }
      const body = await res.json().catch(() => null);
      const error = new Error(
        `${service} ${method} ${new URL(url).pathname} failed (${res.status}): ` +
          (body?.error?.message ?? body?.message ?? "no details")
      );
      error.status = res.status;
      throw error;
    }
  }

  function stripe(path, { method, params } = {}) {
    return request("Stripe", `https://api.stripe.com/v1${path}`, {
      token: config.STRIPE_SANDBOX_SECRET_KEY,
      method,
      body: params && new URLSearchParams(params),
    });
  }

  function vercel(path, { method, body, query } = {}) {
    const url = new URL(`https://api.vercel.com${path}`);
    url.searchParams.set("teamId", config.VERCEL_TEAM_ID);
    for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
    return request("Vercel", url.href, {
      token: config.VERCEL_TOKEN,
      method,
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  }

  function neon(path) {
    return request(
      "Neon",
      `https://console.neon.tech/api/v2/projects/${config.NEON_PROJECT_ID}${path}`,
      { token: config.NEON_API_KEY }
    );
  }

  const projectPath = encodeURIComponent(config.VERCEL_PROJECT_ID);

  // --- Lookups --------------------------------------------------------------

  async function listManagedEndpoints() {
    const all = [];
    let after = "";
    for (;;) {
      const page = await stripe(`/webhook_endpoints?limit=100${after}`);
      all.push(...page.data);
      if (!page.has_more) break;
      after = `&starting_after=${page.data.at(-1).id}`;
    }
    return all.filter(
      (e) =>
        e.livemode !== true &&
        e.metadata?.managed_by === MANAGED_BY &&
        e.metadata?.vercel_project === config.VERCEL_PROJECT_ID
    );
  }

  // Our variables only: a managed key, one Git branch, Preview and nothing else.
  async function listManagedVariables() {
    const { envs } = await vercel(`/v10/projects/${projectPath}/env`);
    return envs.filter((v) => {
      const targets = [v.target ?? []].flat();
      return (
        MANAGED_KEYS.includes(v.key) &&
        Boolean(v.gitBranch) &&
        targets.length === 1 &&
        targets[0] === "preview" &&
        v.comment?.startsWith(MANAGED_BY)
      );
    });
  }

  async function hasOpenPullRequest(branch) {
    const owner = config.GITHUB_REPOSITORY.split("/")[0];
    const head = encodeURIComponent(`${owner}:${branch}`);
    const pulls = await request(
      "GitHub",
      `https://api.github.com/repos/${config.GITHUB_REPOSITORY}/pulls?state=open&head=${head}`,
      { token: config.GITHUB_TOKEN }
    );
    return pulls.length > 0;
  }

  async function listDeployments(branch) {
    const { deployments } = await vercel("/v7/deployments", {
      query: { projectId: config.VERCEL_PROJECT_ID, branch, limit: "50" },
    });
    return deployments
      .filter((d) => d.target !== "production")
      .sort((a, b) => b.created - a.created);
  }

  const stateOf = (deployment) => deployment.readyState ?? deployment.state;

  async function waitUntilSettled(find, what) {
    const start = now();
    for (;;) {
      const deployment = await find();
      if (deployment && SETTLED.has(stateOf(deployment))) return deployment;
      const elapsed = now() - start;
      if (!deployment && elapsed > APPEAR_TIMEOUT_MS) return null;
      if (elapsed > BUILD_TIMEOUT_MS) {
        throw new Error(`Timed out waiting for ${what}.`);
      }
      await sleep(POLL_MS);
    }
  }

  // The stable `<project>-git-<branch>-<team>.vercel.app` host. Read from Vercel
  // rather than built here, because Vercel truncates and hashes long names.
  async function branchHost(deployment) {
    const detail = await vercel(`/v13/deployments/${deployment.uid}`);
    const host =
      detail.meta?.branchAlias ??
      [...(detail.automaticAliases ?? []), ...(detail.alias ?? [])].find((a) =>
        a.includes("-git-")
      );
    if (!host) throw new Error("Vercel reported no Git branch URL.");
    return host;
  }

  // Stripe can't send custom headers, so on protected Previews the bypass secret
  // has to travel in the endpoint URL. Never log that URL.
  function bypassSecret(project) {
    const isProtected = [
      project.ssoProtection,
      project.passwordProtection,
      project.trustedIps,
    ].some((rule) => rule && rule.deploymentType !== "production");
    if (!isProtected) return null;
    const bypasses = Object.entries(project.protectionBypass ?? {}).filter(
      ([, bypass]) => bypass.scope === "automation-bypass"
    );
    const [secret] =
      bypasses.find(([, bypass]) => bypass.isEnvVar !== false) ??
      bypasses[0] ??
      [];
    if (!secret) {
      throw new Error(
        "Previews use Deployment Protection but the project has no Protection " +
          "Bypass for Automation secret. Create one under Settings → Deployment Protection."
      );
    }
    mask(secret);
    return secret;
  }

  async function neonEndpointId(branch) {
    const name = `preview/${branch}`;
    const { branches } = await neon(
      `/branches?search=${encodeURIComponent(name)}`
    );
    const match = branches.find((b) => b.name === name);
    if (!match || match.default || match.primary) {
      throw new Error(
        `No Neon branch "${name}". Check the Neon–Vercel integration creates one per Preview.`
      );
    }
    const { endpoints } = await neon(`/branches/${match.id}/endpoints`);
    const endpoint = endpoints.find((e) => e.type === "read_write");
    if (!endpoint) throw new Error(`Neon branch "${name}" has no compute.`);
    return endpoint.id;
  }

  // --- Changes --------------------------------------------------------------

  const deleteEndpoint = async (endpoint) => {
    try {
      await stripe(`/webhook_endpoints/${endpoint.id}`, { method: "DELETE" });
      log(`Deleted Stripe endpoint ${endpoint.id}.`);
    } catch (err) {
      if (err.status !== 404) throw err;
    }
  };

  // A variable's comment records what its (unreadable) value belongs to, which
  // is how a later run knows whether it is still current.
  const commentFor = (id) => `${MANAGED_BY}: ${id}`;

  async function setVariables(branch, variables) {
    const result = await vercel(`/v10/projects/${projectPath}/env`, {
      method: "POST",
      query: { upsert: "true" },
      body: variables.map((v) => ({
        ...v,
        target: ["preview"],
        gitBranch: branch,
      })),
    });
    if (result.failed?.length) {
      const reasons = result.failed.map((f) => f.error?.message ?? f.error?.code);
      throw new Error(`Vercel rejected variables: ${reasons.join("; ")}`);
    }
    log(`Set ${variables.map((v) => v.key).join(", ")} for this branch.`);
  }

  // Returns the variable to write, or null when endpoint and secret both stand.
  async function ensureEndpoint(branch, url, variables) {
    const existing = (await listManagedEndpoints()).filter(
      (e) => e.metadata.git_branch === branch
    );
    const secretComment = variables.find((v) => v.key === SECRET_KEY)?.comment;
    const current = existing.find((e) => commentFor(e.id) === secretComment);

    // Extras double-deliver, and an endpoint whose secret we didn't store is
    // useless: Stripe reveals a signing secret only once, at creation.
    for (const endpoint of existing) {
      if (endpoint !== current) await deleteEndpoint(endpoint);
    }

    const events = Object.fromEntries(
      WEBHOOK_EVENTS.map((event, i) => [`enabled_events[${i}]`, event])
    );
    if (current) {
      const upToDate =
        current.url === url &&
        current.status === "enabled" &&
        [...current.enabled_events].sort().join() ===
          [...WEBHOOK_EVENTS].sort().join();
      if (!upToDate) {
        // Updating keeps the signing secret, so no new deployment is needed.
        await stripe(`/webhook_endpoints/${current.id}`, {
          method: "POST",
          params: { url, disabled: "false", ...events },
        });
        log(`Updated Stripe endpoint ${current.id}.`);
      }
      return null;
    }

    const created = await stripe("/webhook_endpoints", {
      method: "POST",
      params: {
        url,
        ...events,
        description: `Vercel Preview: ${branch}`,
        "metadata[managed_by]": MANAGED_BY,
        "metadata[vercel_project]": config.VERCEL_PROJECT_ID,
        "metadata[git_branch]": branch,
      },
    });
    mask(created.secret);
    log(`Created Stripe endpoint ${created.id}.`);
    return {
      key: SECRET_KEY,
      value: created.secret,
      type: "sensitive",
      comment: commentFor(created.id),
    };
  }

  // Deployments capture variables when created, so one made earlier needs
  // replacing. This starts from `gitSource`: redeploying by `deploymentId` would
  // inherit the old deployment's variables.
  async function redeploy(branch, deployment, project) {
    const sha = deployment.meta?.githubCommitSha;
    if (!sha) throw new Error("The Preview has no Git commit to redeploy.");
    const [org, repo] = config.GITHUB_REPOSITORY.split("/");
    const created = await vercel("/v13/deployments", {
      method: "POST",
      query: { forceNew: "1" },
      body: {
        name: project.name,
        project: project.id,
        gitSource: { type: "github", org, repo, ref: branch, sha },
      },
    });
    log(`Redeploying ${sha.slice(0, 7)} with the new variables…`);
    const done = await waitUntilSettled(
      () => vercel(`/v13/deployments/${created.id}`),
      "the redeployment"
    );
    if (stateOf(done) !== "READY") {
      throw new Error(`The redeployment ended as ${stateOf(done)}.`);
    }
  }

  // An unsigned request must get past Deployment Protection and be turned away
  // by the webhook route itself.
  async function verifyReachable(url) {
    let last;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (attempt) await sleep(5000);
      const res = await fetch(url, { method: "POST", redirect: "manual" });
      const body = await res.json().catch(() => null);
      if (res.status === 400 && body?.error === "Missing signature.") {
        log("Verified: the webhook route is reachable and configured.");
        return;
      }
      last = `${res.status}${body?.error ? ` ${JSON.stringify(body.error)}` : ""}`;
    }
    throw new Error(`The webhook route is not ready (got ${last}).`);
  }

  // --- Commands -------------------------------------------------------------

  async function provision(branch, sha) {
    const project = await vercel(`/v9/projects/${projectPath}`);
    if (branch === (project.link?.productionBranch ?? "main")) {
      throw new Error("Refusing to manage the production branch.");
    }

    // Waiting for the build tells us whether this branch has a storefront
    // Preview at all (admin-only pushes are cancelled by the ignored build
    // step), and gives Neon time to create its branch.
    await waitUntilSettled(
      async () =>
        (await listDeployments(branch)).find(
          (d) => d.meta?.githubCommitSha === sha
        ),
      "the Preview deployment"
    );
    const serving = (await listDeployments(branch)).find(
      (d) => stateOf(d) === "READY"
    );
    if (!serving) {
      log("This branch has no ready storefront Preview — nothing to do.");
      return;
    }

    const host = await branchHost(serving);
    const url = new URL(`https://${host}${WEBHOOK_PATH}`);
    const bypass = bypassSecret(project);
    if (bypass) url.searchParams.set("x-vercel-protection-bypass", bypass);
    const databaseId = await neonEndpointId(branch);

    const ours = async () =>
      (await listManagedVariables()).filter((v) => v.gitBranch === branch);
    const variables = await ours();
    const changes = [];
    const secret = await ensureEndpoint(branch, url.href, variables);
    if (secret) changes.push(secret);
    if (
      variables.find((v) => v.key === DATABASE_KEY)?.comment !==
      commentFor(databaseId)
    ) {
      changes.push({
        key: DATABASE_KEY,
        value: databaseId,
        type: "encrypted",
        comment: commentFor(databaseId),
      });
    }
    if (changes.length) await setVariables(branch, changes);

    // Compared by time, not by `changes`, so a run that died before
    // redeploying is finished by the next one.
    const latestChange = Math.max(
      ...(await ours()).map((v) => v.updatedAt ?? v.createdAt ?? 0)
    );
    if (serving.created <= latestChange) {
      await redeploy(branch, serving, project);
    }
    await verifyReachable(url.href);
    log(`Webhook ready: https://${host}${WEBHOOK_PATH}`);
  }

  async function cleanup(branch) {
    if (await hasOpenPullRequest(branch)) {
      log(`"${branch}" still has an open pull request — keeping its webhook.`);
      return;
    }
    // Endpoint first, so Stripe stops sending before the secret disappears.
    for (const endpoint of await listManagedEndpoints()) {
      if (endpoint.metadata.git_branch === branch) await deleteEndpoint(endpoint);
    }
    const ids = (await listManagedVariables())
      .filter((v) => v.gitBranch === branch)
      .map((v) => v.id);
    if (ids.length) {
      await vercel(`/v1/projects/${projectPath}/env`, {
        method: "DELETE",
        body: { ids },
      });
    }
    log(`Cleaned up "${branch}" (${ids.length} variable(s) removed).`);
  }

  async function sweep() {
    const branches = new Set([
      ...(await listManagedEndpoints()).map((e) => e.metadata.git_branch),
      ...(await listManagedVariables()).map((v) => v.gitBranch),
    ]);
    for (const branch of branches) await cleanup(branch);
    log(`Swept ${branches.size} branch(es).`);
  }

  return { provision, cleanup, sweep };
}

async function main() {
  const [command] = process.argv.slice(2);
  const manager = createManager(readConfig(process.env));
  const { GIT_BRANCH: branch, GIT_SHA: sha } = process.env;
  if (command === "sweep") return manager.sweep();
  if (!branch) throw new Error("GIT_BRANCH is required.");
  if (command === "cleanup") return manager.cleanup(branch);
  if (command !== "provision") throw new Error(`Unknown command: ${command}`);
  if (!sha) throw new Error("GIT_SHA is required.");
  return manager.provision(branch, sha);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`[preview-webhooks] ${err.message}`);
    process.exit(1);
  });
}
