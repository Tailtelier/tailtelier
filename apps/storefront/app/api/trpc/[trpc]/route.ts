import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/lib/trpc/root";
import { createContext } from "@/lib/trpc/init";

// Single HTTP entry point for every tRPC procedure. The `[trpc]` catch-all
// segment lets one handler serve all procedures (e.g. /api/trpc/checkout.create).
const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext,
  });

export { handler as GET, handler as POST };
