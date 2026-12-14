import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import ApiError, { type ApiErrorCode } from "./api-error";
import queryClient from "./query-client";

const { retry, retryDelay } = queryClient.getDefaultOptions().queries as {
  retry: (failureCount: number, error: Error) => boolean;
  retryDelay: (attempt: number) => number;
};

const apiError = (status: number) =>
  new ApiError("x", { status, code: "INTERNAL_ERROR" });

describe("retry rule", () => {
  it.each([400, 401, 404, 429, 499])("never retries a %i", (status) => {
    // ACT & ASSERT
    expect(retry(0, apiError(status))).toBe(false);
  });

  it.each([0, 500, 502, 503])(
    "retries a failure with status %i (the server may be waking up)",
    (status) => {
      // ACT & ASSERT
      expect(retry(0, apiError(status))).toBe(true);
    },
  );

  it("retries an error that is not an ApiError", () => {
    // ACT & ASSERT
    expect(retry(0, new Error("boom"))).toBe(true);
  });

  it("gives up after 8 retries", () => {
    // ACT & ASSERT
    expect(retry(7, apiError(503))).toBe(true);
    expect(retry(8, apiError(503))).toBe(false);
  });
});

describe("retry delay", () => {
  it("doubles from 1s: 1s, 2s, 4s, then 8s", () => {
    // ACT & ASSERT
    expect([0, 1, 2, 3].map(retryDelay)).toEqual([1000, 2000, 4000, 8000]);
  });

  it("never waits more than 8s", () => {
    // ACT & ASSERT
    expect([4, 5, 10, 50].map(retryDelay)).toEqual([8000, 8000, 8000, 8000]);
  });
});

describe("the real retries, with fake timers", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // A query that fails at once, without a network: the test is only about
  // the waiting between the attempts, which the fake timers skip. (Nine real
  // requests to the mock server took longer than the test's time limit on a
  // slow CI machine.)
  const startFailingQuery = (status: number, code: ApiErrorCode) => {
    const times: number[] = [];
    // A client with the app's own defaults, so no cache is shared with other tests
    const client = new QueryClient({
      defaultOptions: queryClient.getDefaultOptions(),
    });
    const outcome = client
      .fetchQuery({
        queryKey: ["boom"],
        queryFn: () => {
          times.push(Date.now());
          return Promise.reject(new ApiError("Failed", { status, code }));
        },
      })
      .then(
        () => "ok",
        (error: ApiError) => error,
      );
    return { times, outcome };
  };

  it("asks 9 times over about 47 seconds for a server error, then shows the error", async () => {
    // ARRANGE
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const { times, outcome } = startFailingQuery(503, "SERVICE_UNAVAILABLE");

    // ACT: let 47 seconds go by without waiting for them
    await vi.advanceTimersByTimeAsync(47_000);
    const result = await outcome;

    // ASSERT
    expect(times).toHaveLength(9);
    const gaps = times.slice(1).map((time, index) => time - times[index]);
    expect(gaps).toEqual([1000, 2000, 4000, 8000, 8000, 8000, 8000, 8000]);
    expect(result).toMatchObject({ status: 503, code: "SERVICE_UNAVAILABLE" });
  });

  it("asks only once for a 404", async () => {
    // ARRANGE
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const { times, outcome } = startFailingQuery(404, "NOT_FOUND");

    // ACT
    await vi.advanceTimersByTimeAsync(60_000);
    const result = await outcome;

    // ASSERT
    expect(times).toHaveLength(1);
    expect(result).toMatchObject({ status: 404 });
  });
});
