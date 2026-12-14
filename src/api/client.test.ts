import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server";
import { fail, ok } from "../test/factories";
import ApiError from "./api-error";
import request from "./client";

const catchError = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("Expected the request to fail");
};

describe("request", () => {
  it("gives back the data inside the success envelope", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/things`, () => ok({ list: [1, 2] })));

    // ACT & ASSERT
    expect(await request("/things")).toEqual({ list: [1, 2] });
  });

  it("sends the parameters, and leaves out the ones that are undefined", async () => {
    // ARRANGE
    let seen = "";
    server.use(
      http.get(`${API}/api/things`, ({ request: req }) => {
        seen = new URL(req.url).search;
        return ok({});
      }),
    );

    // ACT
    await request("/things", { page: 2, q: undefined, limit: 8 });

    // ASSERT
    expect(seen).toBe("?page=2&limit=8");
  });

  it("turns an error response into an ApiError with its status, code and details", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/things/9`, () =>
        fail(404, "NOT_FOUND", "Question not found", { id: 9 }),
      ),
    );

    // ACT
    const error = await catchError(request("/things/9"));

    // ASSERT
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      message: "Question not found",
      status: 404,
      code: "NOT_FOUND",
      details: { id: 9 },
      isNotFound: true,
    });
  });

  it("keeps the code of a validation error", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/things`, () => fail(400, "VALIDATION_ERROR")),
    );

    // ACT
    const error = await catchError(request("/things"));

    // ASSERT
    expect(error).toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    expect(error.isNotFound).toBe(false);
  });

  it("reports a network failure as NETWORK_ERROR with status 0", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/things`, () => HttpResponse.error()));

    // ACT
    const error = await catchError(request("/things"));

    // ASSERT
    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    expect(error.cause).toBeDefined();
  });

  it("reports an answer that is not JSON as INVALID_RESPONSE, with the status", async () => {
    // ARRANGE: what a proxy's error page looks like
    server.use(
      http.get(
        `${API}/api/things`,
        () => new HttpResponse("<html>Bad gateway</html>", { status: 502 }),
      ),
    );

    // ACT
    const error = await catchError(request("/things"));

    // ASSERT
    expect(error).toMatchObject({ status: 502, code: "INVALID_RESPONSE" });
  });

  it("reports JSON that is not the API's envelope as INVALID_RESPONSE", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/things`, () => HttpResponse.json({ hi: 1 })),
    );

    // ACT
    const error = await catchError(request("/things"));

    // ASSERT
    expect(error).toMatchObject({ status: 200, code: "INVALID_RESPONSE" });
  });

  it("does not trust a success envelope that comes with an error status", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/things`, () => ok({ list: [] }, 500)));

    // ACT
    const error = await catchError(request("/things"));

    // ASSERT
    expect(error).toMatchObject({ status: 500, code: "INVALID_RESPONSE" });
  });
});
