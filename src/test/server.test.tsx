import { useQuery } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { API, server } from "./server";
import { renderWithProviders } from "./render";

const Probe = () => {
  const { data, isError } = useQuery({
    queryKey: ["probe"],
    queryFn: async () => (await fetch(`${API}/api/probe`)).json(),
  });
  if (isError) return <p>failed</p>;
  return <p>{data ? data.word : "loading"}</p>;
};

describe("test setup", () => {
  it("answers API calls from the mock server, with a fresh query client", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/probe`, () => HttpResponse.json({ word: "hello" })),
    );

    // ACT
    renderWithProviders(<Probe />);

    // ASSERT
    expect(await screen.findByText("hello")).toBeInTheDocument();
  });

  it("fails a request that no handler answers, so the real API is never called", async () => {
    // ARRANGE: MSW also prints the unanswered request; keep the output clean
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const realFetch = vi.spyOn(globalThis, "fetch");

    // ACT
    renderWithProviders(<Probe />);

    // ASSERT
    expect(await screen.findByText("failed")).toBeInTheDocument();
    // The request was stopped by the mock server, not sent anywhere
    expect(realFetch).toHaveBeenCalledTimes(1);
    await expect(realFetch.mock.results[0].value).rejects.toMatchObject({
      cause: { message: expect.stringContaining('"error" strategy') },
    });
  });
});
