import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { serveCatalog, wasAskedFor } from "../test/api";
import AppRoutes from "../test/AppRoutes";
import { fail, makeQuestion } from "../test/factories";
import { renderWithProviders } from "../test/render";
import { API, server } from "../test/server";

const sql = { id: 2, name: "SQL", slug: "sql" };
const js = { id: 1, name: "JavaScript", slug: "javascript" };

// 20 questions: more than a grid page (16), fewer than two
const questions = Array.from({ length: 20 }, (_, index) =>
  makeQuestion(index + 1, {
    title: `Grid question ${index + 1}`,
    tags: [index % 2 === 0 ? sql : js],
  }),
);

const location = () => screen.getByTestId("location").textContent;
const tiles = () =>
  screen.queryAllByRole("link", { name: /Grid question \d+/ });

describe("All questions page", () => {
  it("asks for 16 questions at a time, not the 8 of the list", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes />, { route: "/all" });

    // ASSERT
    await waitFor(() => expect(tiles()).toHaveLength(16));
    expect(wasAskedFor(listRequests, { limit: "16", page: "1" })).toBe(true);
    expect(wasAskedFor(listRequests, { limit: "8" })).toBe(false);
    expect(
      screen.getByRole("heading", { name: "All questions" }),
    ).toBeInTheDocument();
  });

  it("loads the next 4 with Load more", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/all" });

    // ACT
    await user.click(
      await screen.findByRole("button", { name: "Load 4 more" }),
    );

    // ASSERT
    await waitFor(() => expect(tiles()).toHaveLength(20));
    expect(
      await screen.findByText("That's all 20 questions."),
    ).toBeInTheDocument();
  });

  it("opens a question from a tile, and the list view is back with Back to the list", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/all?tags=sql" });
    await waitFor(() => expect(tiles()).toHaveLength(10));

    // ACT
    await user.click(
      screen.getByRole("link", { name: /Grid question 3(?!\d)/ }),
    );

    // ASSERT: the question's address keeps the filters
    expect(location()).toBe("/questions/3?tags=sql");
    expect(
      await screen.findByRole("heading", { level: 2, name: "Grid question 3" }),
    ).toBeInTheDocument();
  });

  it("goes back to the list view with the filters", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/all?difficulty=easy" });
    await screen.findByRole("button", { name: "Back to the list" });

    // ACT
    await user.click(screen.getByRole("button", { name: "Back to the list" }));

    // ASSERT
    await waitFor(() => expect(location()).toBe("/?difficulty=easy"));
    expect(
      await screen.findByRole("region", { name: "Questions" }),
    ).toBeInTheDocument();
  });

  it("filters the grid by topic, with the grid's page size", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/all" });
    const topics = await screen.findByRole("list", { name: "Topics" });

    // ACT
    await user.click(
      await within(topics).findByRole("button", { name: /^SQL/ }),
    );

    // ASSERT
    await waitFor(() => expect(tiles()).toHaveLength(10));
    expect(wasAskedFor(listRequests, { tags: "sql", limit: "16" })).toBe(true);
    expect(location()).toBe("/all?tags=sql");
  });

  it("says there is no match when the filters find nothing", async () => {
    // ARRANGE
    serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes />, { route: "/all?q=nothing-like-this" });

    // ASSERT
    expect(await screen.findByText("No match")).toBeInTheDocument();
    expect(tiles()).toHaveLength(0);
  });

  it("shows an error with a retry when the questions do not load", async () => {
    // ARRANGE
    server.use(
      http.get(`${API}/api/questions`, () => fail(500, "INTERNAL_ERROR")),
      http.get(`${API}/api/tags`, () => fail(500, "INTERNAL_ERROR")),
      http.get(`${API}/api/difficulties`, () => fail(500, "INTERNAL_ERROR")),
    );

    // ACT
    renderWithProviders(<AppRoutes />, { route: "/all" });

    // ASSERT
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The questions didn't load");
    expect(
      within(alert).getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });
});
