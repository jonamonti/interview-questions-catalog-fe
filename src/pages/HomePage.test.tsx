import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { fail, makeQuestion, ok, pageOf } from "../test/factories";
import { serveCatalog, wasAskedFor } from "../test/api";
import AppRoutes from "../test/AppRoutes";
import { renderWithProviders } from "../test/render";
import { API, server } from "../test/server";

const js = { id: 1, name: "JavaScript", slug: "javascript" };
const sql = { id: 2, name: "SQL", slug: "sql" };
const react = { id: 3, name: "React", slug: "react" };

const questions = [
  makeQuestion(1, {
    title: "What is a closure?",
    tags: [js],
    difficulty: "medium",
  }),
  makeQuestion(2, {
    title: "Which SQL joins do you know?",
    tags: [sql],
    difficulty: "easy",
  }),
  makeQuestion(3, {
    title: "What does useEffect do?",
    tags: [react, js],
    difficulty: "hard",
  }),
  makeQuestion(4, {
    title: "What is a primary key?",
    tags: [sql],
    difficulty: "easy",
  }),
  makeQuestion(5, {
    title: "How does a promise work?",
    tags: [js],
    difficulty: "medium",
  }),
];

const location = () => screen.getByTestId("location").textContent;
// The cards slide in one after another (a pile effect), and a card that has not
// arrived is hidden, so a test waits until the number it expects are visible
const expectCards = (count: number, name: RegExp = /\?/) =>
  waitFor(() =>
    expect(cardsIn().queryAllByRole("button", { name })).toHaveLength(count),
  );
const cardsIn = () => within(screen.getByRole("region", { name: "Questions" }));

describe("home page: the list", () => {
  it("shows a card for every question once they load", async () => {
    // ARRANGE
    serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes />);

    // ASSERT
    expect(
      await cardsIn().findByRole("button", { name: /What is a closure\?/ }),
    ).toBeInTheDocument();
    await expectCards(5, /\?/);
    expect(
      await screen.findByText(
        "5 questions · 3 topics · from my own interviews",
      ),
    ).toBeInTheDocument();
  });

  it("shows placeholder cards while the questions load, then the questions", async () => {
    // ARRANGE: the answer waits until the test lets it go
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/api/questions`, async ({ request }) => {
        await gate;
        return ok(pageOf(questions, request.url));
      }),
      http.get(`${API}/api/tags`, () => ok({ list: [] })),
      http.get(`${API}/api/difficulties`, () => ok({ list: [] })),
    );

    // ACT
    renderWithProviders(<AppRoutes />);

    // ASSERT: busy, with no question yet
    expect(screen.getByText("Loading questions…")).toBeInTheDocument();
    const busyList = screen
      .getAllByRole("list")
      .find((list) => list.getAttribute("aria-busy") === "true");
    expect(busyList).toBeDefined();
    expect(
      screen.queryByRole("button", { name: /closure/ }),
    ).not.toBeInTheDocument();

    // ACT
    release();

    // ASSERT
    expect(
      await screen.findByRole("button", { name: /closure/ }),
    ).toBeInTheDocument();
  });

  it("says so when the catalog is empty", async () => {
    // ARRANGE
    serveCatalog([]);

    // ACT
    renderWithProviders(<AppRoutes />);

    // ASSERT
    expect(await screen.findByText("No questions yet")).toBeInTheDocument();
  });

  it("shows an error with a Try again button, and the list when it works the second time", async () => {
    // ARRANGE: the first answer is a failure
    let calls = 0;
    server.use(
      http.get(`${API}/api/questions`, ({ request }) => {
        calls += 1;
        return calls === 1
          ? fail(500, "INTERNAL_ERROR")
          : ok(pageOf(questions, request.url));
      }),
      http.get(`${API}/api/tags`, () => ok({ list: [] })),
      http.get(`${API}/api/difficulties`, () => ok({ list: [] })),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);

    // ASSERT
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The questions didn't load");

    // ACT
    await user.click(within(alert).getByRole("button", { name: "Try again" }));

    // ASSERT
    expect(
      await screen.findByRole("button", { name: /closure/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("home page: Load more", () => {
  const many = Array.from({ length: 10 }, (_, index) =>
    makeQuestion(index + 1, { title: `Question number ${index + 1}` }),
  );

  it("adds the next page and then says that is all", async () => {
    // ARRANGE
    serveCatalog(many);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    const more = await screen.findByRole("button", { name: "Load 2 more" });
    expect(screen.getByText("8 of 10")).toBeInTheDocument();

    // ACT
    await user.click(more);

    // ASSERT
    expect(
      await screen.findByText("That's all 10 questions."),
    ).toBeInTheDocument();
    await expectCards(10, /Question number \d+/);
    expect(
      screen.queryByRole("button", { name: /Load/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the loaded questions and offers a retry when the next page fails", async () => {
    // ARRANGE: page 2 fails the first time
    let failed = false;
    server.use(
      http.get(`${API}/api/questions`, ({ request }) => {
        const page = new URL(request.url).searchParams.get("page");
        if (page === "2" && !failed) {
          failed = true;
          return fail(500, "INTERNAL_ERROR");
        }
        return ok(pageOf(many, request.url));
      }),
      http.get(`${API}/api/tags`, () => ok({ list: [] })),
      http.get(`${API}/api/difficulties`, () => ok({ list: [] })),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    await user.click(
      await screen.findByRole("button", { name: "Load 2 more" }),
    );

    // ASSERT: an inline retry, and the 8 questions are still there
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load more questions.");
    await expectCards(8, /Question number \d+/);

    // ACT
    await user.click(within(alert).getByRole("button", { name: "Try again" }));

    // ASSERT
    expect(
      await screen.findByText("That's all 10 questions."),
    ).toBeInTheDocument();
  });
});

describe("home page: filters", () => {
  it("filters by topic: the request, the address, the pressed chip and the list", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    const topics = await screen.findByRole("list", { name: "Topics" });

    // ACT
    await user.click(
      await within(topics).findByRole("button", { name: /^SQL/ }),
    );

    // ASSERT
    await expectCards(2, /\?/);
    expect(
      within(topics).getByRole("button", { name: /^SQL/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(wasAskedFor(listRequests, { tags: "sql" })).toBe(true);
    expect(location()).toBe("/?tags=sql");
    expect(screen.getByText("2 of 5 questions")).toBeInTheDocument();
  });

  it("filters by difficulty", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    const levels = await screen.findByRole("list", { name: "Difficulty" });

    // ACT
    await user.click(
      await within(levels).findByRole("button", { name: /Hard/ }),
    );

    // ASSERT
    await expectCards(1, /\?/);
    expect(wasAskedFor(listRequests, { difficulty: "hard" })).toBe(true);
    expect(location()).toBe("/?difficulty=hard");
  });

  it("switches between matching any topic and all topics", async () => {
    // ARRANGE: two topics selected; any gives 4 questions, all gives 1
    const { listRequests } = serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/?tags=javascript,react" });
    await expectCards(3, /\?/);
    const toggle = screen.getByRole("group", { name: "Match topics" });

    // ACT
    await user.click(within(toggle).getByRole("button", { name: "all" }));

    // ASSERT
    await expectCards(1, /\?/);
    expect(wasAskedFor(listRequests, { match: "all" })).toBe(true);
    expect(within(toggle).getByRole("button", { name: "all" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(location()).toContain("match=all");
  });

  it("starts from the filters in the address", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes />, { route: "/?difficulty=easy&tags=sql" });

    // ASSERT
    await expectCards(2, /\?/);
    expect(wasAskedFor(listRequests, { tags: "sql", difficulty: "easy" })).toBe(
      true,
    );
  });

  it("clears every filter with the Clear button", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: "/?tags=sql&match=all" });
    await screen.findByText("2 of 5 questions");

    // ACT
    await user.click(screen.getByRole("button", { name: "Clear all filters" }));

    // ASSERT
    expect(await screen.findByText("5 questions")).toBeInTheDocument();
    expect(location()).toBe("/");
  });
});

describe("home page: search", () => {
  it("waits for a pause in typing, then asks once and writes the address", async () => {
    // ARRANGE
    const { listRequests } = serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    await screen.findByRole("button", { name: /closure/ });
    const before = listRequests.length;

    // ACT: five keys in a row
    await user.type(
      screen.getByRole("searchbox", { name: "Search questions" }),
      "join",
    );

    // ASSERT: the list narrows to the match, with a single request for the text
    await expectCards(1, /\?/);
    const searches = listRequests
      .slice(before)
      .filter((url) => url.searchParams.has("q"));
    expect(searches.map((url) => url.searchParams.get("q"))).toEqual(["join"]);
    expect(location()).toBe("/?q=join");
  });

  it("says there is no match, and clearing the search brings the questions back", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    await screen.findByRole("button", { name: /closure/ });

    // ACT
    await user.type(
      screen.getByRole("searchbox", { name: "Search questions" }),
      "zzz",
    );

    // ASSERT
    expect(await screen.findByText("No match")).toBeInTheDocument();
    expect(screen.getByText(/No question matches "zzz"/)).toBeInTheDocument();

    // ACT
    await user.click(screen.getByRole("button", { name: "Clear search" }));

    // ASSERT
    expect(
      await screen.findByRole("button", { name: /closure/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("No match")).not.toBeInTheDocument();
    expect(location()).toBe("/");
  });
});
