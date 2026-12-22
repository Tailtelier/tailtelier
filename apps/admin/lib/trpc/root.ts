import { router } from "./init";
import { adminRouter } from "./routers/admin";

// Root tRPC router for the standalone admin portal.
export const appRouter = router({
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
