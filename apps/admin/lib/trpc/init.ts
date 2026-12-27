import { initTRPC, TRPCError } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { ZodError } from "zod";
import { extractClientIp } from "@/lib/client-ip";
import { requireAdminSession } from "@/lib/session";

export function createContext({ req }: FetchCreateContextFnOptions) {
  return { headers: req.headers };
}

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({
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

// Procedure for studio-only operations. Verifies the revocable Better Auth
// session against Postgres, checks `ADMIN_ALLOWED_EMAILS`, and enforces MFA
// completion on every tRPC call because `/api/trpc` sits outside the page
// middleware matcher.
export const adminProcedure = t.procedure.use(async ({ ctx, next }) => {
  const auth = await requireAdminSession(ctx.headers);

  if (auth.status === "unconfigured") {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Admin authentication is not configured.",
    });
  }

  if (auth.status === "unauthenticated") {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Admin sign-in required.",
    });
  }

  if (auth.status === "forbidden") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access is not authorized for this account.",
    });
  }

  if (auth.status === "mfa_required") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "MFA enrollment required.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      adminUser: auth.user,
      adminSession: auth.session,
      mfaMethod: auth.mfaMethod,
      clientIp: extractClientIp(ctx.headers),
    },
  });
});
