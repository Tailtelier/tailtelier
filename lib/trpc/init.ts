import { initTRPC, TRPCError } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { ZodError } from "zod";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin/auth";

// tRPC initialization — the single place where the server's procedure builders
// and the request context are defined. Routers import `router`/`publicProcedure`
// from here; the fetch route adapter imports `createContext`.

// The context is built once per request. We expose the incoming headers so
// procedures can read request metadata (e.g. the `origin` used to build Stripe
// redirect URLs) without reaching for globals.
export function createContext({ req }: FetchCreateContextFnOptions) {
  return { headers: req.headers };
}

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({
  // Surface field-level validation details to the client. When a procedure's
  // Zod `input` schema rejects a payload, tRPC throws a BAD_REQUEST whose
  // `cause` is the ZodError; we attach its flattened form so callers get
  // per-field messages (typed as `data.zodError` on TRPCClientError) instead
  // of a single opaque string.
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.code === "BAD_REQUEST" && error.cause instanceof ZodError
            ? error.cause.flatten()
            : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

// Read a single cookie value out of a raw Cookie header.
function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return undefined;
}

// Procedure for studio-only operations. The `/admin` middleware protects the
// admin *pages*, but tRPC is served from `/api/trpc` (outside that matcher), so
// every admin procedure re-verifies the session cookie here. Mirrors the
// middleware: no ADMIN_PASSWORD ⇒ the portal is off ⇒ unauthorized.
export const adminProcedure = t.procedure.use(async ({ ctx, next }) => {
  const password = env.ADMIN_PASSWORD;
  const token = readCookie(ctx.headers.get("cookie"), ADMIN_COOKIE);
  const ok =
    !!password && (await verifyAdminSession(token, password, Date.now()));
  if (!ok) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Admin sign-in required.",
    });
  }
  return next();
});
