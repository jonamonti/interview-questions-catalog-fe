import { act } from "@testing-library/react";
import { useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { renderHookWithProviders } from "../test/render";
import useQuestionFilters, { NO_FILTERS } from "./useQuestionFilters";

// The filters and the address, so a test can read what the hook wrote
const setUp = (route = "/") =>
  renderHookWithProviders(
    () => ({ filters: useQuestionFilters(), location: useLocation() }),
    { route },
  );

describe("useQuestionFilters: reading the address", () => {
  it("has no filters on a plain address", () => {
    // ACT
    const { result } = setUp("/");

    // ASSERT
    expect(result.current.filters.filters).toEqual(NO_FILTERS);
    expect(result.current.filters.hasActiveFilters).toBe(false);
  });

  it("reads tags, match, difficulty and search", () => {
    // ACT
    const { result } = setUp(
      "/?tags=react,sql&match=all&difficulty=hard,easy&q=join",
    );

    // ASSERT: difficulties come back in easy, medium, hard order
    expect(result.current.filters.filters).toEqual({
      tags: ["react", "sql"],
      match: "all",
      difficulty: ["easy", "hard"],
      q: "join",
    });
    expect(result.current.filters.hasActiveFilters).toBe(true);
  });

  it("ignores a match value it does not know, and unknown difficulties", () => {
    // ACT
    const { result } = setUp("/?match=some&difficulty=bogus,medium&tags=,a,");

    // ASSERT
    expect(result.current.filters.filters).toMatchObject({
      match: "any",
      difficulty: ["medium"],
      tags: ["a"],
    });
  });

  it("ignores campaign tags and other parameters", () => {
    // ACT
    const { result } = setUp("/?utm_source=linkedin&foo=bar");

    // ASSERT
    expect(result.current.filters.filters).toEqual(NO_FILTERS);
    expect(result.current.filters.hasActiveFilters).toBe(false);
  });
});

describe("useQuestionFilters: writing the address", () => {
  it("adds a tag, keeps tags sorted, and removes it when toggled again", () => {
    // ARRANGE
    const { result } = setUp("/");

    // ACT & ASSERT
    act(() => result.current.filters.toggleTag("sql"));
    act(() => result.current.filters.toggleTag("react"));
    expect(result.current.location.search).toBe("?tags=react%2Csql");
    act(() => result.current.filters.toggleTag("react"));
    expect(result.current.location.search).toBe("?tags=sql");
    act(() => result.current.filters.toggleTag("sql"));
    expect(result.current.location.search).toBe("");
  });

  it("toggles difficulties in easy, medium, hard order", () => {
    // ARRANGE
    const { result } = setUp("/");

    // ACT
    act(() => result.current.filters.toggleDifficulty("hard"));
    act(() => result.current.filters.toggleDifficulty("easy"));

    // ASSERT
    expect(result.current.filters.filters.difficulty).toEqual(["easy", "hard"]);
    expect(
      new URLSearchParams(result.current.location.search).get("difficulty"),
    ).toBe("easy,hard");
  });

  it("writes match=all, and leaves it out for the default (any)", () => {
    // ARRANGE
    const { result } = setUp("/");

    // ACT & ASSERT
    act(() => result.current.filters.setMatch("all"));
    expect(result.current.location.search).toBe("?match=all");
    act(() => result.current.filters.setMatch("any"));
    expect(result.current.location.search).toBe("");
  });

  it("writes the search text, and removes it when it is only spaces", () => {
    // ARRANGE
    const { result } = setUp("/");

    // ACT & ASSERT
    act(() => result.current.filters.setQuery("join"));
    expect(result.current.location.search).toBe("?q=join");
    act(() => result.current.filters.setQuery("   "));
    expect(result.current.location.search).toBe("");
  });

  it("keeps the other parameters of the address, such as the page's own", () => {
    // ARRANGE
    const { result } = setUp("/?other=1");

    // ACT
    act(() => result.current.filters.toggleTag("sql"));

    // ASSERT
    expect(
      new URLSearchParams(result.current.location.search).get("other"),
    ).toBe("1");
  });

  it("clears every filter at once", () => {
    // ARRANGE
    const { result } = setUp("/?tags=sql&match=all&difficulty=hard&q=join");

    // ACT
    act(() => result.current.filters.clearFilters());

    // ASSERT
    expect(result.current.location.search).toBe("");
    expect(result.current.filters.filters).toEqual(NO_FILTERS);
  });

  it("counts a non-default match as an active filter", () => {
    // ACT
    const { result } = setUp("/?match=all");

    // ASSERT
    expect(result.current.filters.hasActiveFilters).toBe(true);
  });
});
