import { setupServer } from "msw/node";

// The mock API. Every test starts with no answers (see setup.ts): a test says
// what the API answers with `server.use(http.get(...))`, so no test depends on
// the real backend or on another test's data.
export const server = setupServer();

export const API = "http://api.test";
