"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";

// Browser Better Auth client for the standalone studio admin portal. Uses the
// current origin (`/api/auth/*`) so production, previews, and local dev work
// with zero hardcoded URLs.
export const authClient = createAuthClient({
  plugins: [twoFactorClient(), passkeyClient()],
});
