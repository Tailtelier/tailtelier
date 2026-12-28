import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "./root";

export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "/api/trpc" })],
});
