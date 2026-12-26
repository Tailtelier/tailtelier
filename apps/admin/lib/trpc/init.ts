import { initTRPC, TRPCError } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { ZodError } from "zod";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, readCookie, verifyAdminSession } from "@/lib/auth";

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

// Procedure for studio-only operations. Re-verifies the signed admin session
// cookie on every tRPC call because `/api/trpc` sits outside the page
// middleware matcher.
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
