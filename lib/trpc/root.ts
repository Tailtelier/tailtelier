import { router } from "./init";
import { checkoutRouter } from "./routers/checkout";
import { ordersRouter } from "./routers/orders";
import { adminRouter } from "./routers/admin";

// The application's single root router. Add new feature routers here.
export const appRouter = router({
  checkout: checkoutRouter,
  orders: ordersRouter,
  admin: adminRouter,
});

// The type the client imports (type-only, so no server code is bundled) to get
// end-to-end type safety over every procedure's inputs and outputs.
export type AppRouter = typeof appRouter;
