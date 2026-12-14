import { waitFor } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { makeQuestion, ok, pageOf } from "../test/factories";
import { renderHookWithProviders } from "../test/render";
import { API, server } from "../test/server";
import useQuestionNeighbours from "./useQuestionNeighbours";

const serve = (count: number) => {
  const all = Array.from({ length: count }, (_, index) =>
    makeQuestion(index + 1),
  );
  const pages: number[] = [];
  server.use(
    http.get(`${API}/api/questions`, ({ request }) => {
      pages.push(Number(new URL(request.url).searchParams.get("page")));
      return ok(pageOf(all, request.url));
    }),
  );
  return pages;
};

describe("useQuestionNeighbours", () => {
  it("gives the question before and the one after, from the loaded list", async () => {
    // ARRANGE
    serve(5);

    // ACT
    const { result } = renderHookWithProviders(() => useQuestionNeighbours(3));
    await waitFor(() => expect(result.current.previous).toBeDefined());

    // ASSERT
    expect(result.current.previous?.id).toBe(2);
    expect(result.current.next?.id).toBe(4);
  });

  it("has no previous for the first question", async () => {
    // ARRANGE
    serve(5);

    // ACT
    const { result } = renderHookWithProviders(() => useQuestionNeighbours(1));
    await waitFor(() => expect(result.current.next).toBeDefined());

    // ASSERT
    expect(result.current.previous).toBeUndefined();
    expect(result.current.next?.id).toBe(2);
  });

  it("has no next for the last question of the last page", async () => {
    // ARRANGE
    serve(5);

    // ACT
    const { result } = renderHookWithProviders(() => useQuestionNeighbours(5));
    await waitFor(() => expect(result.current.previous).toBeDefined());

    // ASSERT
    expect(result.current.next).toBeUndefined();
  });

  it("gives nothing for a question that is not in the list, or no id", async () => {
    // ARRANGE
    const pages = serve(5);

    // ACT
    const unknown = renderHookWithProviders(() => useQuestionNeighbours(99));
    const none = renderHookWithProviders(() =>
      useQuestionNeighbours(undefined),
    );
    await waitFor(() => expect(pages.length).toBeGreaterThan(0));

    // ASSERT
    expect(unknown.result.current).toEqual({
      previous: undefined,
      next: undefined,
    });
    expect(none.result.current).toEqual({
      previous: undefined,
      next: undefined,
    });
  });

  it("loads the next page when the question is the last one loaded", async () => {
    // ARRANGE: 10 questions, 8 per page: question 8 is the last of page 1
    const pages = serve(10);

    // ACT
    const { result } = renderHookWithProviders(() => useQuestionNeighbours(8));

    // ASSERT: page 2 is asked for, and its first question becomes the next
    await waitFor(() => expect(result.current.next?.id).toBe(9));
    expect(pages).toEqual([1, 2]);
    expect(result.current.previous?.id).toBe(7);
  });

  it("does not load another page for a question in the middle", async () => {
    // ARRANGE
    const pages = serve(10);

    // ACT
    const { result } = renderHookWithProviders(() => useQuestionNeighbours(3));
    await waitFor(() => expect(result.current.next?.id).toBe(4));
    await new Promise((resolve) => setTimeout(resolve, 50));

    // ASSERT
    expect(pages).toEqual([1]);
  });
});
