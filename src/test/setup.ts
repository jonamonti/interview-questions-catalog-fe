import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { installBrowserStubs, resetMedia } from "./browser";
import { server } from "./server";

// The answer panel fades for 0.4 s between questions, and the search waits 0.3 s
// after the last key: a wait of a second would be too tight on a slow machine
configure({ asyncUtilTimeout: 3000 });

// A request nothing answers is an error, so a test can never reach the real API
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(installBrowserStubs);
afterEach(() => {
  server.resetHandlers();
  cleanup();
  resetMedia();
  // Nothing saved or set by one test reaches the next
  if (typeof window !== "undefined") {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  }
});
afterAll(() => server.close());
