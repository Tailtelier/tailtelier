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
  /** Start a Stripe checkout for the given cart. Redirects on success. */
  checkout: (input: CheckoutInput) => Promise<void>;
  /** True from the moment checkout starts until it errors (stays true through
   *  the redirect on success, since the page is navigating away). */
  loading: boolean;
  /** User-facing error message from the last attempt, or null. */
  error: string | null;
};

// Wraps the typed tRPC checkout mutation with the loading/error state and the
// success redirect, so components just call `checkout(...)` and render state.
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
      window.location.href = url; // redirect to Stripe-hosted checkout
    } catch (err) {
      // TRPCClientError carries the server's message (and `data.zodError` with
      // per-field validation details when the payload was rejected).
      const message =
        err instanceof TRPCClientError
          ? err.message
          : "Could not start checkout.";
      setError(message);
      setLoading(false);
    }
  }, []);

  return { checkout, loading, error };
}
