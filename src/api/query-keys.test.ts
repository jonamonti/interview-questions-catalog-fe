import { describe, expect, it } from "vitest";
import { queryKeys } from "./query-keys";

describe("queryKeys", () => {
  it("keeps the list of 8 and the list of 16 apart", () => {
    // ARRANGE
    const filters = { tags: ["sql"], match: "any" as const };

    // ACT & ASSERT
    expect(queryKeys.questions.list(filters, 8)).not.toEqual(
      queryKeys.questions.list(filters, 16),
    );
  });

  it("gives the same key for the same filters", () => {
    // ACT & ASSERT
    expect(queryKeys.questions.list({ q: "a" }, 8)).toEqual(
      queryKeys.questions.list({ q: "a" }, 8),
    );
  });

  it("gives a different key for different filters", () => {
    // ACT & ASSERT
    expect(queryKeys.questions.list({ q: "a" }, 8)).not.toEqual(
      queryKeys.questions.list({ q: "b" }, 8),
    );
  });

  it("has a key per question, and one for no question yet", () => {
    // ACT & ASSERT
    expect(queryKeys.questions.detail(3)).toEqual(["questions", "detail", 3]);
    expect(queryKeys.questions.detail(undefined)).not.toEqual(
      queryKeys.questions.detail(3),
    );
  });
});
