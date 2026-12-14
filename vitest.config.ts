import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Tests run with Vitest, which reuses Vite's own machinery (so imports, JSX and
// CSS modules work as in the app). Only the React plugin is loaded: the build
// plugins in vite.config.ts (Sentry, the Content Security Policy) are not needed.
export default defineConfig({
  plugins: [react()],
  // Set at build time by vite.config.ts; a fixed value here
  define: { __APP_RELEASE__: JSON.stringify("test") },
  test: {
    // A browser-like page (jsdom) for the components and hooks. A test file that
    // needs none starts with `// @vitest-environment node`.
    environment: "jsdom",
    // Spies and stubbed globals from one test never reach the next
    restoreMocks: true,
    unstubGlobals: true,
    setupFiles: ["src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "worker/**/*.test.ts"],
    // Never the real API: every call goes to this address, and src/test/server.ts
    // answers it. A call nothing answers fails the test.
    env: { VITE_API_URL: "http://api.test" },
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
