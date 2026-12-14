import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router";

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

// The same for a hook. With `path` (for example "/questions/:id") the hook runs
// inside a route with that pattern, so `useParams` can read the address.
export const renderHookWithProviders = <Result, Props = undefined>(
  hook: (props: Props) => Result,
  {
    route = "/",
    path,
    initialProps,
  }: { route?: string; path?: string; initialProps?: Props } = {},
) => {
  const queryClient = createTestQueryClient();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        {path ? (
          <Routes>
            <Route path={path} element={children} />
          </Routes>
        ) : (
          children
        )}
      </MemoryRouter>
    </QueryClientProvider>
  );
  return {
    queryClient,
    ...renderHook(hook, {
      wrapper: Wrapper,
      initialProps: initialProps as Props,
    }),
  };
};
