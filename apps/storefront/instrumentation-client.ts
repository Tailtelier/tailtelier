import { initBotId } from "botid/client/core";

// Next.js loads `instrumentation-client.ts` once before hydration.
// `@vercel/blob/client`'s `upload()` posts to `/api/photo/upload` via browser
// `fetch`, so registering the route here attaches BotID challenge headers
// transparently for both `ProductBuyForm` and `OrderConversation`.
initBotId({
  protect: [{ path: "/api/photo/upload", method: "POST" }],
});
