// @vitest-environment node
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { parseRoute, robotsTxt, sitemapXml } from "./routes.ts";

describe("parseRoute", () => {
  it("knows the pages of the app", () => {
    assert.deepEqual(parseRoute("/"), { kind: "home" });
    assert.deepEqual(parseRoute("/all"), { kind: "all" });
    assert.deepEqual(parseRoute("/privacy"), { kind: "privacy" });
    assert.deepEqual(parseRoute("/sentry-test"), { kind: "hidden" });
  });

  it("ignores a trailing slash", () => {
    assert.deepEqual(parseRoute("/all/"), { kind: "all" });
    assert.deepEqual(parseRoute("/questions/32/"), {
      kind: "question",
      id: 32,
    });
  });

  it("reads the id of a question", () => {
    assert.deepEqual(parseRoute("/questions/32"), { kind: "question", id: 32 });
    assert.deepEqual(parseRoute("/questions/2147483647"), {
      kind: "question",
      id: 2147483647,
    });
  });

  for (const path of [
    "/questions/abc",
    "/questions/0",
    "/questions/-1",
    "/questions/007",
    "/questions/2147483648",
    "/questions/12345678901",
    "/questions/1/extra",
    "/questions/",
    "/nothing-here",
  ]) {
    it(`does not treat ${path} as a question or a file`, () => {
      assert.deepEqual(parseRoute(path), { kind: "unknown" });
    });
  }

  it("hands files to the assets", () => {
    for (const path of [
      "/assets/index-abc.js",
      "/favicon.svg",
      "/og-image.png",
      "/.well-known/security.txt",
    ])
      assert.deepEqual(parseRoute(path), { kind: "asset" }, path);
  });

  it("serves robots.txt and sitemap.xml itself", () => {
    assert.deepEqual(parseRoute("/robots.txt"), { kind: "robots" });
    assert.deepEqual(parseRoute("/sitemap.xml"), { kind: "sitemap" });
  });
});

describe("robotsTxt", () => {
  it("allows everything, hides the test page and names the sitemap", () => {
    const text = robotsTxt("https://example.com");
    assert.match(text, /^User-agent: \*$/m);
    assert.match(text, /^Allow: \/$/m);
    assert.match(text, /^Disallow: \/sentry-test$/m);
    assert.match(text, /^Sitemap: https:\/\/example\.com\/sitemap\.xml$/m);
  });
});

describe("sitemapXml", () => {
  it("lists the pages and every question, in id order", () => {
    const xml = sitemapXml("https://example.com", [
      { id: 25, updatedAt: "2026-12-03T10:00:00.000Z" },
      { id: 24 },
    ]);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(locs, [
      "https://example.com/",
      "https://example.com/all",
      "https://example.com/privacy",
      "https://example.com/questions/24",
      "https://example.com/questions/25",
    ]);
  });

  it("gives lastmod as a day, only when it is known", () => {
    const xml = sitemapXml("https://example.com", [
      { id: 1, updatedAt: "2026-12-03T10:00:00.000Z" },
      { id: 2, updatedAt: "not a date" },
      { id: 3 },
    ]);
    assert.equal([...xml.matchAll(/<lastmod>/g)].length, 1);
    assert.match(xml, /<lastmod>2026-12-03<\/lastmod>/);
  });

  it("is well-formed: the declaration comes first and addresses are escaped", () => {
    const xml = sitemapXml("https://example.com/?a=1&b=2", []);
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(xml.includes("a=1&amp;b=2"));
    assert.ok(!xml.includes("&b=2"));
  });
});
