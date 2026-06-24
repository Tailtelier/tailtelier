import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Vitest setup for the unit-test suite. Mirrors tsconfig's "@/*": ["./*"]
// alias so tests import modules exactly like the app does, and runs in jsdom
// so the React hook/component tests have a DOM.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
