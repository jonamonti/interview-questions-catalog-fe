import { screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { serveCatalog } from "../../test/api";
import { setMedia } from "../../test/browser";
import { fail, makeQuestion } from "../../test/factories";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import QuestionPlaceholder from "./QuestionPlaceholder";

// A drawing surface that records what is drawn. Any method of it is a spy.
const makeContext = () =>
  new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => (target[key] ??= vi.fn()),
    set: (target, key: string, value) => ((target[key] = value), true),
  });

describe("the empty answer panel", () => {
  it("invites the visitor to pick a question once there are some", async () => {
    // ARRANGE
    serveCatalog([makeQuestion(1)]);

    // ACT
    renderWithProviders(<QuestionPlaceholder />);

    // ASSERT
    expect(
      await screen.findByText(/Pick a question from the list on the left/),
    ).toBeInTheDocument();
  });

  it("says nothing loaded when the list failed", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/questions`, () => fail(500, "INTERNAL_ERROR")),
    );

    // ACT
    renderWithProviders(<QuestionPlaceholder />);

    // ASSERT
    expect(await screen.findByText("Nothing loaded yet")).toBeInTheDocument();
  });

  it("says nothing while the catalog is empty", async () => {
    // ARRANGE
    serveCatalog([]);

    // ACT
    renderWithProviders(<QuestionPlaceholder />);
    await waitFor(() =>
      expect(document.querySelector("canvas")).not.toBeNull(),
    );
    await new Promise((resolve) => setTimeout(resolve, 100));

    // ASSERT
    expect(screen.queryByText(/Pick a question/)).not.toBeInTheDocument();
    expect(screen.queryByText("Nothing loaded yet")).not.toBeInTheDocument();
  });
});

describe("the falling tiles in the empty answer panel", () => {
  const setUp = () => {
    const context = makeContext();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    // jsdom has no Path2D
    vi.stubGlobal("Path2D", class {});
    serveCatalog([makeQuestion(1)]);
    return context;
  };

  it("draws the pile once and starts no animation when reduced motion is on", async () => {
    // ARRANGE
    const context = setUp();
    setMedia((query) => query === "(prefers-reduced-motion: reduce)");
    const frames = vi.spyOn(window, "requestAnimationFrame");
    const timers = vi.spyOn(window, "setInterval");

    // ACT
    renderWithProviders(<QuestionPlaceholder />);

    // ASSERT: Matter.js settles the pile at once and it is drawn a single time
    await waitFor(() => expect(context.fill).toHaveBeenCalled());
    expect(frames).not.toHaveBeenCalled();
    // (other code may use timers; this one is the tiles' drop timer, every 90 ms)
    expect(timers).not.toHaveBeenCalledWith(expect.any(Function), 90);
  });

  it("runs the animation when reduced motion is not asked for", async () => {
    // ARRANGE
    setUp();
    const frames = vi.spyOn(window, "requestAnimationFrame");
    const timers = vi.spyOn(window, "setInterval");

    // ACT
    renderWithProviders(<QuestionPlaceholder />);

    // ASSERT: a frame loop and the timer that drops the tiles one by one
    await waitFor(() => expect(frames).toHaveBeenCalled());
    expect(timers).toHaveBeenCalledWith(expect.any(Function), 90);
  });
});
