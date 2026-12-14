import { act, waitFor } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import ApiError from "../api/api-error";
import type { QuestionFilters } from "../api/types";
import { fail, makeQuestion, ok, pageOf } from "../test/factories";
import { renderHookWithProviders } from "../test/render";
import { API, server } from "../test/server";
import useQuestions from "./useQuestions";

const catalog = Array.from({ length: 5 }, (_, index) =>
  makeQuestion(index + 1),
);

const serveCatalog = (all = catalog) => {
  const urls: string[] = [];
  server.use(
    http.get(`${API}/api/questions`, ({ request }) => {
      urls.push(request.url);
      return ok(pageOf(all, request.url));
    }),
  );
  return urls;
};

describe("useQuestions", () => {
  it("gives the questions of the first page and the total of the whole catalog", async () => {
    // ARRANGE
    serveCatalog();

    // ACT
    const { result } = renderHookWithProviders(() => useQuestions({}, 2));
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ASSERT
    expect(result.current.data?.questions.map((q) => q.id)).toEqual([1, 2]);
    expect(result.current.data?.total).toBe(5);
    expect(result.current.hasNextPage).toBe(true);
  });

  it("loads page 2 on fetchNextPage and puts it after page 1", async () => {
    // ARRANGE
    const urls = serveCatalog();
    const { result } = renderHookWithProviders(() => useQuestions({}, 2));
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ACT
    await act(() => result.current.fetchNextPage());

    // ASSERT
    await waitFor(() =>
      expect(result.current.data?.questions.map((q) => q.id)).toEqual([
        1, 2, 3, 4,
      ]),
    );
    expect(new URL(urls[1]).searchParams.get("page")).toBe("2");
  });

  it("has no next page after the last one", async () => {
    // ARRANGE
    serveCatalog();
    const { result } = renderHookWithProviders(() => useQuestions({}, 2));
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ACT: pages 2 and 3 (the last one holds a single question)
    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.questions).toHaveLength(4));
    await act(() => result.current.fetchNextPage());

    // ASSERT
    await waitFor(() => expect(result.current.data?.questions).toHaveLength(5));
    expect(result.current.hasNextPage).toBe(false);
  });

  it("has no next page when everything fits on one", async () => {
    // ARRANGE
    serveCatalog(catalog.slice(0, 2));

    // ACT
    const { result } = renderHookWithProviders(() => useQuestions({}, 8));
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ASSERT
    expect(result.current.hasNextPage).toBe(false);
  });

  it("sends the filters and the page size", async () => {
    // ARRANGE
    const urls = serveCatalog();

    // ACT
    const { result } = renderHookWithProviders(() =>
      useQuestions({ tags: ["sql"], match: "all", q: "join" }, 16),
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ASSERT
    const params = new URL(urls[0]).searchParams;
    expect(params.get("tags")).toBe("sql");
    expect(params.get("match")).toBe("all");
    expect(params.get("q")).toBe("join");
    expect(params.get("limit")).toBe("16");
  });

  it("keeps showing the previous list while new filters load", async () => {
    // ARRANGE: the answer for the second filter waits until the test lets it go
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/api/questions`, async ({ request }) => {
        const q = new URL(request.url).searchParams.get("q");
        if (q === "slow") await gate;
        return ok(pageOf(q === "slow" ? [catalog[4]] : catalog, request.url));
      }),
    );
    const { result, rerender } = renderHookWithProviders(
      (filters: QuestionFilters) => useQuestions(filters, 8),
      { initialProps: {} },
    );
    await waitFor(() => expect(result.current.data?.total).toBe(5));

    // ACT
    rerender({ q: "slow" });

    // ASSERT: still the old list, marked as a placeholder
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(true));
    expect(result.current.data?.questions).toHaveLength(5);

    // ACT: the new answer arrives
    release();

    // ASSERT
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.questions.map((q) => q.id)).toEqual([5]);
  });

  it("reports an error when the API fails (no retries in tests)", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/questions`, () =>
        fail(500, "INTERNAL_ERROR", "Boom"),
      ),
    );

    // ACT
    const { result } = renderHookWithProviders(() => useQuestions({}));
    await waitFor(() => expect(result.current.isError).toBe(true));

    // ASSERT
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.data).toBeUndefined();
  });
});
