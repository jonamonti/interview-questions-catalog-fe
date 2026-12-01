import { QueryClient } from "@tanstack/react-query";
import ApiError from "./api-error";

const retryFunction = (failureCount: number, error: Error): boolean => {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status <= 499) return false;
  }
  // The free API host can take up to a minute to wake up, so keep trying
  // (about 47 seconds in total, see retryDelay) before showing an error.
  return failureCount < 8;
};

// 1s, 2s, 4s, then 8s between attempts.
const retryDelay = (attempt: number): number =>
  Math.min(1000 * 2 ** attempt, 8000);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: retryFunction, retryDelay },
  },
});

export default queryClient;
