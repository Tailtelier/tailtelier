import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { passkey } from "@better-auth/passkey";
import { eq } from "drizzle-orm";
import { getDb } from "@tailtelier/shared/db";
import {
  adminAccounts,
  adminPasskeys,
  adminRateLimits,
  adminSessions,
  adminTwoFactors,
  adminUsers,
  adminVerifications,
} from "@tailtelier/shared/db/schema";
import { sendEmail } from "@tailtelier/shared/emails";
import { AdminPasswordResetEmail } from "@tailtelier/shared/emails/admin-password-reset";
import {
  env,
  isAdminAuthConfigured,
  isAdminEmailConfigured,
  type Env,
} from "@/lib/env";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  ADMIN_PASSWORD_RESET_TTL_SECONDS,
  ADMIN_RATE_LIMIT_RULES,
  ADMIN_SESSION_TTL_SECONDS,
  ADMIN_SESSION_UPDATE_AGE_SECONDS,
  deriveAuthMethodFromContext,
  getAdminCookieConfig,
  isEmailAllowlisted,
} from "@/lib/auth-config";

export const ADMIN_AUTH_ISSUER = "Tailtelier Studio Admin";

// Drizzle schema mapping Better Auth's logical model keys to our namespaced
// `admin_*` Postgres tables in `@tailtelier/shared/db/schema`.
export const adminAuthDrizzleSchema = {
  user: adminUsers,
  session: adminSessions,
  account: adminAccounts,
  verification: adminVerifications,
  twoFactor: adminTwoFactors,
  passkey: adminPasskeys,
  rateLimit: adminRateLimits,
};

type DbInstance = ReturnType<typeof getDb>;

export type SendPasswordResetEmailFn = (args: {
  to: string;
  name: string | null;
  resetUrl: string;
  expiresInMinutes: number;
  logoUrl: string | null;
}) => Promise<unknown>;

export function buildAuthOptions(params: {
  db: DbInstance;
  config: Env;
  sendPasswordResetEmail?: SendPasswordResetEmailFn;
}): BetterAuthOptions {
  const { db, config, sendPasswordResetEmail } = params;
  const cookieConfig = getAdminCookieConfig(config);
  const rpID = config.BETTER_AUTH_URL
    ? new URL(config.BETTER_AUTH_URL).hostname
    : undefined;
  const logoUrl = config.NEXT_PUBLIC_SITE_URL
    ? `${config.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "")}/logo.png`
    : null;
  const emailResetEnabled = Boolean(
    sendPasswordResetEmail || isAdminEmailConfigured(config)
  );
  const deliverResetEmail: SendPasswordResetEmailFn =
    sendPasswordResetEmail ??
    (async ({ to, name, resetUrl, expiresInMinutes, logoUrl: brandLogo }) => {
      await sendEmail({
        to,
        subject: "Reset your Tailtelier Studio Admin password",
        react: AdminPasswordResetEmail({
          recipientName: name,
          resetUrl,
          expiresInMinutes,
          logoUrl: brandLogo,
        }),
      });
    });

  const socialProviders: BetterAuthOptions["socialProviders"] =
    config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: config.GOOGLE_CLIENT_ID,
            clientSecret: config.GOOGLE_CLIENT_SECRET,
            prompt: "select_account",
          },
        }
      : undefined;

  return {
    appName: ADMIN_AUTH_ISSUER,
    secret: config.BETTER_AUTH_SECRET,
    ...(config.BETTER_AUTH_URL ? { baseURL: config.BETTER_AUTH_URL } : {}),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: adminAuthDrizzleSchema,
      // Neon's HTTP driver does not support interactive multi-statement
      // transactions; Better Auth's Drizzle adapter executes sequentially when
      // `transaction` is false.
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      // Invite-only studio admin portal: public self-registration is disabled.
      disableSignUp: true,
      minPasswordLength: ADMIN_PASSWORD_MIN_LENGTH,
      maxPasswordLength: ADMIN_PASSWORD_MAX_LENGTH,
      // Immediately revoke all existing Postgres sessions after a password reset.
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: ADMIN_PASSWORD_RESET_TTL_SECONDS,
      ...(emailResetEnabled
        ? {
            sendResetPassword: async ({ user, url }) => {
              // Defense-in-depth: never send reset links to emails removed
              // from `ADMIN_ALLOWED_EMAILS`.
              if (
                !isEmailAllowlisted(user.email, config.ADMIN_ALLOWED_EMAILS)
              ) {
                return;
              }
              await deliverResetEmail({
                to: user.email,
                name: user.name ?? null,
                resetUrl: url,
                expiresInMinutes: Math.round(
                  ADMIN_PASSWORD_RESET_TTL_SECONDS / 60
                ),
                logoUrl,
              });
            },
          }
        : {}),
    },
    ...(socialProviders ? { socialProviders } : {}),
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    session: {
      expiresIn: ADMIN_SESSION_TTL_SECONDS,
      updateAge: ADMIN_SESSION_UPDATE_AGE_SECONDS,
      freshAge: ADMIN_SESSION_TTL_SECONDS,
      // Disable cookie caching so session revocation in Postgres takes effect
      // immediately across all serverless instances.
      cookieCache: {
        enabled: false,
      },
      additionalFields: {
        authMethod: {
          type: "string",
          required: false,
          input: false,
        },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: ADMIN_RATE_LIMIT_RULES,
    },
    advanced: {
      // Better Auth's `useSecureCookies: true` unconditionally prepends
      // `__Secure-`, which would collide with `__Host-` (producing
      // `__Secure-__Host-...`). Instead we manage the `__Host-` prefix and
      // `Secure` attribute explicitly via `getAdminCookieConfig`.
      useSecureCookies: false,
      cookiePrefix: cookieConfig.cookiePrefix,
      defaultCookieAttributes: cookieConfig.sessionCookieAttributes,
      cookies: {
        session_token: {
          name: cookieConfig.sessionCookieName,
          attributes: cookieConfig.sessionCookieAttributes,
        },
        state: {
          attributes: cookieConfig.oauthStateCookieAttributes,
        },
        oauth_state: {
          attributes: cookieConfig.oauthStateCookieAttributes,
        },
      },
      ipAddress: {
        ipAddressHeaders: [
          "x-vercel-forwarded-for",
          "x-real-ip",
          "x-forwarded-for",
        ],
      },
      // On Vercel Preview deployments where `BETTER_AUTH_URL` is omitted,
      // infer the preview origin from forwarded proxy headers.
      ...(config.BETTER_AUTH_URL ? {} : { trustedProxyHeaders: true }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const normalizedEmail = user.email.trim().toLowerCase();
            if (
              !isEmailAllowlisted(normalizedEmail, config.ADMIN_ALLOWED_EMAILS)
            ) {
              throw new APIError("FORBIDDEN", {
                message:
                  "This email address is not authorized for Tailtelier Studio Admin.",
              });
            }
            return {
              data: {
                ...user,
                email: normalizedEmail,
              },
            };
          },
        },
      },
      session: {
        create: {
          before: async (session, context) => {
            const user = context?.context.internalAdapter
              ? await context.context.internalAdapter.findUserById(
                  session.userId
                )
              : (
                  await db
                    .select({ email: adminUsers.email })
                    .from(adminUsers)
                    .where(eq(adminUsers.id, session.userId))
                    .limit(1)
                )[0];

            if (!isEmailAllowlisted(user?.email, config.ADMIN_ALLOWED_EMAILS)) {
              throw new APIError("FORBIDDEN", {
                message:
                  "This email address is not authorized for Tailtelier Studio Admin.",
              });
            }

            const authMethod = deriveAuthMethodFromContext(context);
            if (authMethod) {
              return {
                data: {
                  ...session,
                  authMethod,
                },
              };
            }
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (
          ctx.path !== "/two-factor/verify-totp" &&
          ctx.path !== "/two-factor/verify-backup-code"
        ) {
          return;
        }
        const returned = ctx.context.returned;
        if (
          !returned ||
          returned instanceof Error ||
          returned instanceof APIError
        ) {
          return;
        }
        const sessionId =
          ctx.context.newSession?.session?.id ??
          ctx.context.session?.session?.id;
        if (!sessionId) {
          return;
        }
        const method =
          ctx.path === "/two-factor/verify-backup-code"
            ? "backup_code"
            : "totp";
        await db
          .update(adminSessions)
          .set({ authMethod: method, updatedAt: new Date() })
          .where(eq(adminSessions.id, sessionId));
      }),
    },
    plugins: [
      twoFactor({
        issuer: ADMIN_AUTH_ISSUER,
        allowPasswordless: true,
      }),
      passkey({
        rpName: ADMIN_AUTH_ISSUER,
        ...(rpID ? { rpID } : {}),
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "required",
        },
        registration: {
          // Enrolling a passkey requires user verification (`userVerification:
          // "required"`), so once registration succeeds we elevate the active
          // session's `authMethod` to `"passkey"` without forcing a re-login.
          afterVerification: async ({ ctx }) => {
            const sessionId = ctx.context.session?.session?.id;
            if (sessionId) {
              await db
                .update(adminSessions)
                .set({ authMethod: "passkey", updatedAt: new Date() })
                .where(eq(adminSessions.id, sessionId));
            }
          },
        },
      }),
      // Must remain the final plugin so Server Actions and route handlers
      // persist Set-Cookie headers cleanly in Next.js.
      nextCookies(),
    ],
  };
}

function createAdminAuth() {
  return betterAuth(
    buildAuthOptions({
      db: getDb(),
      config: env,
    })
  );
}

export type AdminAuth = ReturnType<typeof createAdminAuth>;

let cachedAuth: AdminAuth | null = null;

/**
 * Lazily construct the Better Auth instance so `apps/admin` builds and boots
 * cleanly when `DATABASE_URL` or `BETTER_AUTH_SECRET` are unset.
 */
export function getAuthOrNull(): AdminAuth | null {
  if (!isAdminAuthConfigured(env)) return null;
  if (!cachedAuth) {
    cachedAuth = createAdminAuth();
  }
  return cachedAuth;
}

export function getAuth(): AdminAuth {
  const instance = getAuthOrNull();
  if (!instance) {
    throw new Error(
      "Admin authentication is not configured (set DATABASE_URL and BETTER_AUTH_SECRET)."
    );
  }
  return instance;
}

export function resetAuthForTests(): void {
  cachedAuth = null;
}
