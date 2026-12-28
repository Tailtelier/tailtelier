import { createRequire } from "node:module";
import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const require = createRequire(import.meta.url);

// Vitest setup for the storefront unit-test suite. Mirrors tsconfig's
// "@/*": ["./*"] alias so tests import modules exactly like the app does, and
// runs in jsdom so the React hook/component tests have a DOM.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // next-intl's `createNavigation` imports the bare specifier
      // "next/navigation", which Vitest's ESM resolver fails to map to the
      // package's "navigation.js" entry. Resolve via Node so it works whether
      // `next` is hoisted to the monorepo root or local to this workspace.
      "next/navigation": require.resolve("next/navigation.js"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    server: {
      // Inline next-intl so Vite (not Node's native ESM resolver) processes its
      // modules — letting the `next/navigation` alias above resolve the bare
      // specifier its `createNavigation` helper imports.
      deps: { inline: ["next-intl"] },
    },
  },
});
