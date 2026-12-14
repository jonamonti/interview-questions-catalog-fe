import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { serveCatalog } from "../test/api";
import AppRoutes from "../test/AppRoutes";
import { fail, makeQuestion, ok } from "../test/factories";
import { renderWithProviders } from "../test/render";
import { API, server } from "../test/server";

const BODY = [
  "A second paragraph with a [link to MDN](https://developer.mozilla.org/) and a [local link](/all).",
  "",
  "```ts",
  "const total = items.length;",
  "```",
  "",
  "| Method | Use |",
  "| ------ | --- |",
  "| map    | transform |",
  "| filter | select |",
].join("\n");

const questions = [
  makeQuestion(1, { title: "First question" }),
  makeQuestion(2, {
    title: "Second question",
    difficulty: "hard",
    tags: [{ id: 1, name: "JavaScript", slug: "javascript" }],
    lead: "Use **hooks** for state, and `useEffect` for side effects.",
    body: BODY,
  }),
  makeQuestion(3, { title: "Third question" }),
];

const location = () => screen.getByTestId("location").textContent;
const article = async () => await screen.findByRole("article");

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).__pwned;
});

describe("question detail: the answer", () => {
  it("shows the title, the topics and the difficulty", async () => {
    // ARRANGE
    serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/2" });

    // ASSERT
    const page = within(await article());
    expect(
      await page.findByRole("heading", { level: 2, name: "Second question" }),
    ).toBeInTheDocument();
    expect(page.getByText("JavaScript")).toBeInTheDocument();
    expect(page.getByText("hard")).toBeInTheDocument();
    expect(document.title).toContain("Second question");
  });

  it("renders the Markdown: bold, inline code, links, a code block and a table", async () => {
    // ARRANGE
    serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/2" });
    const page = within(await article());

    // ASSERT: the lead (inline Markdown)
    expect(
      await page.findByText("hooks", { selector: "strong" }),
    ).toBeInTheDocument();
    expect(
      page.getByText("useEffect", { selector: "code" }),
    ).toBeInTheDocument();
    // The body: a code block named by its language
    expect(
      await page.findByRole("group", { name: "ts code" }),
    ).toHaveTextContent("const total = items.length;");
    expect(
      page.getByText("ts", { selector: "figcaption" }),
    ).toBeInTheDocument();
    // A table, in a region the keyboard can scroll
    const region = await page.findByRole("region", { name: /Table/ });
    const table = within(region).getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Method", "Use"]);
    expect(
      within(table).getByRole("cell", { name: "transform" }),
    ).toBeInTheDocument();
  });

  it("opens links to other sites in a new tab, and keeps links on the site where they are", async () => {
    // ARRANGE
    serveCatalog(questions);

    // ACT
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/2" });
    const page = within(await article());

    // ASSERT
    const external = await page.findByRole("link", { name: "link to MDN" });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    const local = page.getByRole("link", { name: "local link" });
    expect(local).not.toHaveAttribute("target");
  });

  it("shows raw HTML in an answer as text and never runs it", async () => {
    // ARRANGE
    const html = [
      "Before.",
      "",
      "<script>window.__pwned = true</script>",
      "",
      '<img src="x" onerror="window.__pwned = true">',
      "",
      "After.",
    ].join("\n");
    serveCatalog([
      makeQuestion(5, { title: "Unsafe", lead: "Lead.", body: html }),
    ]);

    // ACT
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/5" });
    const page = await article();
    await within(page).findByText("After.");

    // ASSERT: no script, no image, nothing ran; the markup is visible as text
    expect(page.querySelector("script")).toBeNull();
    expect(page.querySelector("img[onerror]")).toBeNull();
    expect(
      (window as unknown as Record<string, unknown>).__pwned,
    ).toBeUndefined();
    expect(page.textContent).toContain(
      "<script>window.__pwned = true</script>",
    );
  });
});

describe("question detail: previous and next", () => {
  it("links to the question before and the one after, and Next moves to it", async () => {
    // ARRANGE
    serveCatalog(questions);
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes detailOnly />, {
      route: "/questions/2?q=question",
    });
    const nav = await screen.findByRole("navigation", {
      name: "Other questions",
    });

    // ASSERT
    expect(
      within(nav).getByRole("link", { name: /Previous.*First question/ }),
    ).toBeInTheDocument();

    // ACT
    await user.click(
      within(nav).getByRole("link", { name: /Next.*Third question/ }),
    );

    // ASSERT: the filters of the address stay
    expect(location()).toBe("/questions/3?q=question");
    expect(
      await screen.findByRole("heading", { level: 2, name: "Third question" }),
    ).toBeInTheDocument();
  });

  it("has only Next on the first question and only Previous on the last", async () => {
    // ARRANGE
    serveCatalog(questions);
    const first = renderWithProviders(<AppRoutes detailOnly />, {
      route: "/questions/1",
    });

    // ASSERT
    const nav = await screen.findByRole("navigation", {
      name: "Other questions",
    });
    expect(
      within(nav).queryByRole("link", { name: /Previous/ }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /Next/ })).toBeInTheDocument();
    first.unmount();

    // ACT
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/3" });

    // ASSERT
    const lastNav = await screen.findByRole("navigation", {
      name: "Other questions",
    });
    expect(
      within(lastNav).getByRole("link", { name: /Previous/ }),
    ).toBeInTheDocument();
    expect(
      within(lastNav).queryByRole("link", { name: /Next/ }),
    ).not.toBeInTheDocument();
  });
});

describe("question detail: when it does not work", () => {
  it.each(["99", "abc", "0"])(
    "says the question does not exist for address %s",
    async (id) => {
      // ARRANGE
      serveCatalog(questions);

      // ACT
      renderWithProviders(<AppRoutes detailOnly />, {
        route: `/questions/${id}`,
      });

      // ASSERT
      expect(
        await screen.findByText("This question doesn't exist"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "See all questions" }),
      ).toBeInTheDocument();
      expect(document.title).toContain("Question not found");
    },
  );

  it("offers a retry when only this answer fails to load", async () => {
    // ARRANGE: the question fails once, the list is fine
    serveCatalog(questions);
    let calls = 0;
    server.use(
      http.get(`${API}/api/questions/2`, () => {
        calls += 1;
        return calls === 1 ? fail(500, "INTERNAL_ERROR") : ok(questions[1]);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes detailOnly />, { route: "/questions/2" });

    // ASSERT
    expect(
      await screen.findByText("This answer didn't load"),
    ).toBeInTheDocument();

    // ACT
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // ASSERT
    expect(
      await screen.findByRole("heading", { level: 2, name: "Second question" }),
    ).toBeInTheDocument();
  });
});
