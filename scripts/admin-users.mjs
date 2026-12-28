// Operator CLI for managing invite-only Tailtelier Studio Admin accounts in
// Neon Postgres (Better Auth `admin_*` tables).
//
// Usage (from repo root):
//   npm run admin:user:create -- --email founder@tailtelier.com [--name "Founder"] [--password "..."]
//   npm run admin:user:reset-password -- --email founder@tailtelier.com [--password "..."]
//   npm run admin:user:list
//   npm run admin:user:revoke -- --email founder@tailtelier.com
//
// Reads DATABASE_URL (and optionally ADMIN_ALLOWED_EMAILS) from the process
// environment, falling back to `.env.local` and `apps/admin/.env.local` when
// present.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "better-auth/crypto";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

function loadEnvFilesIfPresent() {
  const candidates = [
    path.resolve(process.cwd(), "apps/admin/.env.local"),
    path.resolve(process.cwd(), ".env.local"),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

export function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") {
      flags.help = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = args[i + 1];
        if (!next || next.startsWith("--")) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i++;
        }
      }
    }
  }
  return flags;
}

export function parseAllowedEmails(raw) {
  if (!raw || !raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    )
  );
}

export function generateInitialPassword() {
  // 18 random bytes -> 24 base64url chars (~144 bits of entropy).
  return crypto.randomBytes(18).toString("base64url");
}

function validateProvidedPassword(providedPassword) {
  if (providedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `--password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    );
  }
  if (providedPassword.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `--password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`
    );
  }
}

function printUsage() {
  console.log(`Tailtelier Studio Admin User CLI

Commands:
  create --email <email> [--name <name>] [--password <password>]
      Provision an invite-only admin account (hashes password with Better Auth scrypt).
      Generates a 24-char random password if --password is omitted.
      Respects ADMIN_ALLOWED_EMAILS when configured.

  reset-password --email <email> [--password <password>]
      Set a new password for an existing admin account (hashes with Better Auth scrypt),
      revoke all active Postgres sessions, and invalidate pending reset links.
      Generates a 24-char random password if --password is omitted.

  list
      List all admin users, MFA status (TOTP / Passkeys), providers, and active session counts.

  revoke --email <email>
      Immediately revoke all active Postgres sessions for the specified admin user.
`);
}

export async function resetAdminPassword({
  sql,
  email: rawEmail,
  password: providedPassword = null,
  hasher = hashPassword,
}) {
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email || !EMAIL_RE.test(email)) {
    throw new Error("Provide a valid --email address.");
  }

  if (providedPassword !== null) {
    validateProvidedPassword(providedPassword);
  }

  const users = await sql`
    SELECT id, email, name FROM admin_users WHERE lower(email) = ${email} LIMIT 1
  `;
  if (users.length === 0) {
    throw new Error(`No admin user found for "${email}".`);
  }

  const user = users[0];
  const password = providedPassword ?? generateInitialPassword();
  const passwordHash = await hasher(password);

  const credAccounts = await sql`
    SELECT id FROM admin_accounts
    WHERE user_id = ${user.id} AND provider_id = 'credential'
    LIMIT 1
  `;

  if (credAccounts.length > 0) {
    await sql`
      UPDATE admin_accounts
      SET password = ${passwordHash}, updated_at = now()
      WHERE id = ${credAccounts[0].id}
    `;
  } else {
    const accountId = crypto.randomUUID();
    await sql`
      INSERT INTO admin_accounts (id, account_id, provider_id, user_id, password)
      VALUES (${accountId}, ${user.id}, 'credential', ${user.id}, ${passwordHash})
    `;
  }

  const revokedSessions = await sql`
    DELETE FROM admin_sessions WHERE user_id = ${user.id} RETURNING id
  `;
  const clearedTokens = await sql`
    DELETE FROM admin_verifications
    WHERE value = ${user.id} AND identifier LIKE 'reset-password:%'
    RETURNING id
  `;

  return {
    userId: user.id,
    email: user.email,
    generatedPassword: providedPassword === null ? password : null,
    revokedSessionCount: revokedSessions.length,
    clearedTokenCount: clearedTokens.length,
    createdCredentialAccount: credAccounts.length === 0,
  };
}

async function cmdCreate(sql, flags) {
  const rawEmail = typeof flags.email === "string" ? flags.email : "";
  const email = rawEmail.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email)) {
    console.error("Error: Provide a valid --email address.");
    process.exit(1);
  }

  const allowedEmails = parseAllowedEmails(process.env.ADMIN_ALLOWED_EMAILS);
  if (allowedEmails.length > 0 && !allowedEmails.includes(email)) {
    console.error(
      `Error: "${email}" is not listed in ADMIN_ALLOWED_EMAILS (${allowedEmails.join(", ")}).\n` +
        `Add it to ADMIN_ALLOWED_EMAILS before provisioning this user.`
    );
    process.exit(1);
  }

  const providedPassword =
    typeof flags.password === "string" ? flags.password : null;
  if (providedPassword !== null) {
    try {
      validateProvidedPassword(providedPassword);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  }

  const password = providedPassword ?? generateInitialPassword();
  const defaultName = email.split("@")[0] || "Studio Admin";
  const name =
    typeof flags.name === "string" && flags.name.trim()
      ? flags.name.trim()
      : defaultName;

  const existing = await sql`
    SELECT id FROM admin_users WHERE lower(email) = ${email} LIMIT 1
  `;
  if (existing.length > 0) {
    console.error(`Error: An admin user with email "${email}" already exists.`);
    process.exit(1);
  }

  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  await sql`
    INSERT INTO admin_users (id, name, email, email_verified, two_factor_enabled)
    VALUES (${userId}, ${name}, ${email}, true, false)
  `;

  await sql`
    INSERT INTO admin_accounts (id, account_id, provider_id, user_id, password)
    VALUES (${accountId}, ${userId}, 'credential', ${userId}, ${passwordHash})
  `;

  console.log(`Created admin user:`);
  console.log(`  ID:    ${userId}`);
  console.log(`  Name:  ${name}`);
  console.log(`  Email: ${email}`);
  if (!providedPassword) {
    console.log(`  Initial password (shown once): ${password}`);
  }
  console.log(
    `\nNext step: Sign in at /login; the portal will require enrolling TOTP 2FA or a WebAuthn Passkey at /mfa-setup before unlocking orders.`
  );
  if (allowedEmails.length === 0) {
    console.warn(
      `\nWarning: ADMIN_ALLOWED_EMAILS is unset in this shell. Ensure "${email}" is added to ADMIN_ALLOWED_EMAILS in your environment before signing in.`
    );
  }
}

async function cmdResetPassword(sql, flags) {
  const rawEmail = typeof flags.email === "string" ? flags.email : "";
  const providedPassword =
    typeof flags.password === "string" ? flags.password : null;

  let result;
  try {
    result = await resetAdminPassword({
      sql,
      email: rawEmail,
      password: providedPassword,
    });
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  console.log(`Reset password for admin user:`);
  console.log(`  ID:               ${result.userId}`);
  console.log(`  Email:            ${result.email}`);
  console.log(`  Revoked sessions: ${result.revokedSessionCount}`);
  if (result.clearedTokenCount > 0) {
    console.log(`  Cleared tokens:   ${result.clearedTokenCount}`);
  }
  if (result.generatedPassword) {
    console.log(`  New password (shown once): ${result.generatedPassword}`);
  }
  console.log(
    `\nExisting sessions were revoked. Sign in at /login with the new password (MFA settings are unchanged).`
  );

  const allowedEmails = parseAllowedEmails(process.env.ADMIN_ALLOWED_EMAILS);
  if (
    allowedEmails.length > 0 &&
    !allowedEmails.includes(String(result.email).toLowerCase())
  ) {
    console.warn(
      `\nWarning: "${result.email}" is not in ADMIN_ALLOWED_EMAILS in this shell and will be blocked from signing in until allowlisted.`
    );
  }
}

async function cmdList(sql) {
  const allowedEmails = parseAllowedEmails(process.env.ADMIN_ALLOWED_EMAILS);
  const rows = await sql`
    SELECT
      u.id,
      u.email,
      u.name,
      u.two_factor_enabled,
      u.created_at,
      (
        SELECT count(*)::int
        FROM admin_sessions s
        WHERE s.user_id = u.id AND s.expires_at > now()
      ) AS active_sessions,
      (
        SELECT count(*)::int
        FROM admin_passkeys p
        WHERE p.user_id = u.id
      ) AS passkey_count,
      (
        SELECT coalesce(string_agg(DISTINCT a.provider_id, ', ' ORDER BY a.provider_id), 'none')
        FROM admin_accounts a
        WHERE a.user_id = u.id
      ) AS providers
    FROM admin_users u
    ORDER BY u.created_at ASC
  `;

  if (rows.length === 0) {
    console.log("No admin users found.");
    return;
  }

  console.table(
    rows.map((r) => ({
      email: r.email,
      name: r.name,
      allowlisted:
        allowedEmails.length === 0
          ? "(unset)"
          : allowedEmails.includes(String(r.email).toLowerCase())
            ? "yes"
            : "NO",
      totp: r.two_factor_enabled ? "enabled" : "off",
      passkeys: r.passkey_count,
      providers: r.providers,
      activeSessions: r.active_sessions,
      createdAt: new Date(r.created_at).toISOString(),
    }))
  );
}

async function cmdRevoke(sql, flags) {
  const rawEmail = typeof flags.email === "string" ? flags.email : "";
  const email = rawEmail.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email)) {
    console.error("Error: Provide a valid --email address.");
    process.exit(1);
  }

  const users = await sql`
    SELECT id, email FROM admin_users WHERE lower(email) = ${email} LIMIT 1
  `;
  if (users.length === 0) {
    console.error(`Error: No admin user found for "${email}".`);
    process.exit(1);
  }

  const userId = users[0].id;
  const deleted = await sql`
    DELETE FROM admin_sessions WHERE user_id = ${userId} RETURNING id
  `;

  console.log(
    `Revoked ${deleted.length} session(s) for ${users[0].email} (userId=${userId}).`
  );
}

async function main() {
  loadEnvFilesIfPresent();

  const [command, ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);

  if (!command || command === "--help" || command === "-h" || flags.help) {
    printUsage();
    process.exit(0);
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      "Error: DATABASE_URL is not set. Configure it in .env.local, apps/admin/.env.local, or your shell."
    );
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  if (command === "create") {
    await cmdCreate(sql, flags);
  } else if (command === "reset-password") {
    await cmdResetPassword(sql, flags);
  } else if (command === "list") {
    await cmdList(sql);
  } else if (command === "revoke") {
    await cmdRevoke(sql, flags);
  } else {
    console.error(`Unknown command: ${command}\n`);
    printUsage();
    process.exit(1);
  }
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  await main();
}
