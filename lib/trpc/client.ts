import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "./root";

// Browser-side tRPC client. `AppRouter` is imported as a type only, so none of
// the server code (Stripe, env, etc.) is pulled into the client bundle — only
// the static shape of the API. Calls like `trpc.checkout.create.mutate(...)`
// are fully typed against the server's procedures.
export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "/api/trpc" })],
});
