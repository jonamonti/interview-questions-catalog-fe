import { describe, expect, it } from "vitest";
import { renderHookWithProviders } from "../test/render";
import useSelectedQuestionId, {
  parseQuestionId,
} from "./useSelectedQuestionId";

describe("parseQuestionId", () => {
  it.each([
    ["1", 1],
    ["32", 32],
    ["2147483647", 2147483647],
  ])("reads %s as a number", (raw, expected) => {
    // ACT & ASSERT
    expect(parseQuestionId(raw)).toBe(expected);
  });

  it.each([undefined, "", "abc", "0", "-1", "007", "1.5", "1e3", " 3", "3 "])(
    "gives undefined for %j",
    (raw) => {
      // ACT & ASSERT
      expect(parseQuestionId(raw)).toBeUndefined();
    },
  );
});

describe("useSelectedQuestionId", () => {
  const read = (route: string) =>
    renderHookWithProviders(() => useSelectedQuestionId(), {
      route,
      path: "/questions/:id",
    }).result.current;

  it("reads the id from the address", () => {
    // ACT & ASSERT
    expect(read("/questions/32")).toBe(32);
  });

  it("gives undefined when the id is not a positive whole number", () => {
    // ACT & ASSERT
    expect(read("/questions/abc")).toBeUndefined();
    expect(read("/questions/0")).toBeUndefined();
  });

  it("gives undefined on a page without an id", () => {
    // ARRANGE
    const { result } = renderHookWithProviders(() => useSelectedQuestionId(), {
      route: "/all",
    });

    // ACT & ASSERT
    expect(result.current).toBeUndefined();
  });
});
