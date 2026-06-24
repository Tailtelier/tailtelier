import { initTRPC } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { ZodError } from "zod";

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
