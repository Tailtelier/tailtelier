import { initTRPC, TRPCError } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { z, ZodError } from "zod";
import {
  ORDER_COOKIE,
  orderAccessSecret,
  verifyOrderAccess,
} from "@/lib/orders/access";

// Storefront tRPC initialization — the single place where the storefront's
// procedure builders and request context are defined. Studio admin procedures
// live exclusively in `apps/admin`.

// The context is built once per request. We expose the incoming headers so
// procedures can read request metadata (e.g. the `origin` used to build Stripe
// redirect URLs, or the `cookie` header for order access) without reaching for
// globals.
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

function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      const raw = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(raw);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

const orderIdInput = z.object({ id: z.string().min(1) });

// Procedure for customer order operations. Re-verifies the signed order_access
// cookie on every tRPC call and scopes it to the requested `input.id`, matching
// the gate on the order page (`/orders/[id]`).
export const orderProcedure = t.procedure
  .input(orderIdInput)
  .use(async ({ ctx, input, next }) => {
    const secret = orderAccessSecret();
    const token = readCookie(ctx.headers.get("cookie"), ORDER_COOKIE);
    const ok =
      !!secret &&
      (await verifyOrderAccess(token, input.id, secret, Date.now()));
    if (!ok) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Order access required.",
      });
    }
    return next();
  });
