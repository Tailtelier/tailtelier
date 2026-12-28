import { router } from "./init";
import { checkoutRouter } from "./routers/checkout";
import { ordersRouter } from "./routers/orders";

// The storefront's root router. Admin procedures are mounted only in the
// separate `apps/admin` deployment.
export const appRouter = router({
  checkout: checkoutRouter,
  orders: ordersRouter,
});

// The type the client imports (type-only, so no server code is bundled) to get
// end-to-end type safety over every procedure's inputs and outputs.
export type AppRouter = typeof appRouter;
