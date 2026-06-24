"use client";

import { useCallback, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import type { inferRouterInputs } from "@trpc/server";
import { trpc } from "./client";
import type { AppRouter } from "./root";

// Input type derived straight from the router definition — no need to reach
// into the server module. If the procedure's Zod schema changes, this follows.
type CheckoutInput = inferRouterInputs<AppRouter>["checkout"]["create"];

type UseCheckout = {
  /** Start a Stripe checkout for the given cart. Returns the checkout URL on
   *  success (the caller performs the redirect), or null on failure. */
  checkout: (input: CheckoutInput) => Promise<string | null>;
  /** True from the moment checkout starts until it errors (stays true on
   *  success, since the caller is expected to navigate away). */
  loading: boolean;
  /** User-facing error message from the last attempt, or null. */
  error: string | null;
};

// Wraps the typed tRPC checkout mutation with its loading/error state. The
// redirect is intentionally left to the caller — the hook just returns the URL.
export function useCheckout(): UseCheckout {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkout = useCallback(async (input: CheckoutInput) => {
    setLoading(true);
    setError(null);
    try {
      // Fully typed call: the input is checked against the server's Zod schema
      // at compile time, and `url` is known to be a string on success.
      const { url } = await trpc.checkout.create.mutate(input);
      return url;
    } catch (err) {
      // TRPCClientError carries the server's message (and `data.zodError` with
      // per-field validation details when the payload was rejected).
      const message =
        err instanceof TRPCClientError
          ? err.message
          : "Could not start checkout.";
      setError(message);
      setLoading(false);
      return null;
    }
  }, []);

  return { checkout, loading, error };
}
