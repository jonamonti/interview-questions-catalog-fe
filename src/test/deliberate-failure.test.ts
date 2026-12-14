import { expect, it } from "vitest";
it("fails on purpose (INT-73 check, removed in the next commit)", () => {
  expect(1 + 1).toBe(3);
});
