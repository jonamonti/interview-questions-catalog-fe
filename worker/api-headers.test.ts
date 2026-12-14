// @vitest-environment node
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { apiHeaders } from "./api-headers.ts";

describe("apiHeaders", () => {
  it("asks for JSON and sends the origin secret when there is one", () => {
    assert.deepEqual(apiHeaders("s3cret-value"), {
      accept: "application/json",
      "x-origin-secret": "s3cret-value",
    });
  });

  it("leaves the secret header out when none is set", () => {
    assert.deepEqual(apiHeaders(undefined), { accept: "application/json" });
    assert.deepEqual(apiHeaders(""), { accept: "application/json" });
  });
});
