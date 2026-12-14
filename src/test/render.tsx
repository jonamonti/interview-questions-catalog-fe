import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";

// A fresh query client for every test, so no answer is remembered from another
// test, and no retries: a failing request shows as an error at once instead of
// after the app's real retry wait (about 47 seconds, see api/query-client.ts).
export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });

// Renders a component the way the app does: with the query client and a router
// that starts at `route` and lives in memory (no real address bar).
export const renderWithProviders = (
  ui: ReactElement,
  { route = "/" }: { route?: string } = {},
) => {
  const queryClient = createTestQueryClient();
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>,
    ),
  };
};
