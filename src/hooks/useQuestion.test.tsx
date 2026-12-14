import { waitFor } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import ApiError from "../api/api-error";
import { fail, makeQuestion, ok } from "../test/factories";
import { renderHookWithProviders } from "../test/render";
import { API, server } from "../test/server";
import useQuestion from "./useQuestion";

describe("useQuestion", () => {
  it("loads the question with that id", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/questions/4`, () => ok(makeQuestion(4))));

    // ACT
    const { result } = renderHookWithProviders(() => useQuestion(4));
    await waitFor(() => expect(result.current.data).toBeDefined());

    // ASSERT
    expect(result.current.data?.title).toBe("Question 4");
  });

  it("makes no request without an id", async () => {
    // ARRANGE: any request would be a failure of the test setup (nothing answers it)
    let requests = 0;
    server.use(
      http.get(`${API}/api/questions/:id`, () => {
        requests++;
        return ok(makeQuestion(1));
      }),
    );

    // ACT
    const { result } = renderHookWithProviders(() => useQuestion(undefined));
    // Give a wrongly started request time to happen
    await new Promise((resolve) => setTimeout(resolve, 50));

    // ASSERT
    expect(requests).toBe(0);
    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.data).toBeUndefined();
  });

  it("starts loading when the id appears", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/questions/2`, () => ok(makeQuestion(2))));
    const { result, rerender } = renderHookWithProviders(
      (id: number | undefined) => useQuestion(id),
      { initialProps: undefined },
    );

    // ACT
    rerender(2);
    await waitFor(() => expect(result.current.data?.id).toBe(2));

    // ASSERT
    expect(result.current.isError).toBe(false);
  });

  it("gives a not-found ApiError for a question that does not exist", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/questions/99`, () => fail(404, "NOT_FOUND")),
    );

    // ACT
    const { result } = renderHookWithProviders(() => useQuestion(99));
    await waitFor(() => expect(result.current.isError).toBe(true));

    // ASSERT
    const error = result.current.error as ApiError;
    expect(error.isNotFound).toBe(true);
    expect(error.status).toBe(404);
  });
});
