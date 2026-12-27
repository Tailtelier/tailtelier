import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, it, expect } from "vitest";
import { verifyPassword } from "better-auth/crypto";

type ResetAdminPasswordFn = (args: {
  sql: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;
  email: string;
  password?: string | null;
}) => Promise<{
  userId: string;
  email: string;
  generatedPassword: string | null;
  revokedSessionCount: number;
  clearedTokenCount: number;
  createdCredentialAccount: boolean;
}>;

async function loadCliModule() {
  const cliPath = path.resolve(__dirname, "../../../scripts/admin-users.mjs");
  return (await import(pathToFileURL(cliPath).href)) as {
    resetAdminPassword: ResetAdminPasswordFn;
  };
}

describe("scripts/admin-users.mjs resetAdminPassword", () => {
  it("updates an existing credential password with a Better Auth scrypt hash, revokes sessions, and clears reset tokens", async () => {
    const { resetAdminPassword } = await loadCliModule();
    const queries: Array<{ text: string; values: unknown[] }> = [];

    const mockSql = async (
      strings: TemplateStringsArray,
      ...values: unknown[]
    ) => {
      const text = strings.join("?").replace(/\s+/g, " ").trim();
      queries.push({ text, values });
      if (text.startsWith("SELECT id, email, name FROM admin_users")) {
        return [{ id: "user_1", email: "founder@tailtelier.com", name: "Founder" }];
      }
      if (text.startsWith("SELECT id FROM admin_accounts")) {
        return [{ id: "acct_1" }];
      }
      if (text.startsWith("DELETE FROM admin_sessions")) {
        return [{ id: "sess_1" }, { id: "sess_2" }];
      }
      if (text.startsWith("DELETE FROM admin_verifications")) {
        return [{ id: "ver_1" }];
      }
      return [];
    };

    const result = await resetAdminPassword({
      sql: mockSql,
      email: "  Founder@Tailtelier.com ",
      password: "new-studio-password-999",
    });

    expect(result).toEqual({
      userId: "user_1",
      email: "founder@tailtelier.com",
      generatedPassword: null,
      revokedSessionCount: 2,
      clearedTokenCount: 1,
      createdCredentialAccount: false,
    });

    const updateQuery = queries.find((q) =>
      q.text.startsWith("UPDATE admin_accounts SET password =")
    );
    expect(updateQuery).toBeDefined();
    const storedHash = String(updateQuery!.values[0]);
    expect(
      await verifyPassword({ hash: storedHash, password: "new-studio-password-999" })
    ).toBe(true);
    expect(
      await verifyPassword({ hash: storedHash, password: "wrong-password-123" })
    ).toBe(false);
  });

  it("generates a 24-char password and inserts a credential account when the user had none (e.g. OAuth-only)", async () => {
    const { resetAdminPassword } = await loadCliModule();
    const queries: Array<{ text: string; values: unknown[] }> = [];

    const mockSql = async (
      strings: TemplateStringsArray,
      ...values: unknown[]
    ) => {
      const text = strings.join("?").replace(/\s+/g, " ").trim();
      queries.push({ text, values });
      if (text.startsWith("SELECT id, email, name FROM admin_users")) {
        return [{ id: "user_oauth", email: "oauth@tailtelier.com", name: "OAuth Admin" }];
      }
      if (text.startsWith("SELECT id FROM admin_accounts")) {
        return [];
      }
      return [];
    };

    const result = await resetAdminPassword({
      sql: mockSql,
      email: "oauth@tailtelier.com",
    });

    expect(result.createdCredentialAccount).toBe(true);
    expect(result.generatedPassword).toBeTruthy();
    expect(result.generatedPassword!.length).toBe(24);

    const insertQuery = queries.find((q) =>
      q.text.startsWith("INSERT INTO admin_accounts")
    );
    expect(insertQuery).toBeDefined();
    const storedHash = String(insertQuery!.values[3]);
    expect(
      await verifyPassword({
        hash: storedHash,
        password: result.generatedPassword!,
      })
    ).toBe(true);
  });

  it("validates email, password bounds, and user existence", async () => {
    const { resetAdminPassword } = await loadCliModule();
    const emptySql = async () => [];

    await expect(
      resetAdminPassword({ sql: emptySql, email: "not-an-email" })
    ).rejects.toThrow("Provide a valid --email address.");

    await expect(
      resetAdminPassword({
        sql: emptySql,
        email: "founder@tailtelier.com",
        password: "short",
      })
    ).rejects.toThrow("at least 12 characters");

    await expect(
      resetAdminPassword({
        sql: emptySql,
        email: "founder@tailtelier.com",
        password: "a".repeat(129),
      })
    ).rejects.toThrow("128 characters or fewer");

    await expect(
      resetAdminPassword({
        sql: emptySql,
        email: "missing@tailtelier.com",
        password: "valid-password-12345",
      })
    ).rejects.toThrow('No admin user found for "missing@tailtelier.com".');
  });
});
