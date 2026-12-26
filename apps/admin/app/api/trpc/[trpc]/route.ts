import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/lib/trpc/root";
import { createContext } from "@/lib/trpc/init";
import { applyAdminResponseHeaders } from "@/lib/security-headers";

const handler = async (req: Request) => {
  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext,
  });
  return applyAdminResponseHeaders(response);
};

export { handler as GET, handler as POST };
