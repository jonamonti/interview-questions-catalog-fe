import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

// Read-only checks of the live site. They never write data, and they never
// press Accept on the visit-counting banner, so Google Analytics stays off and
// these runs add nothing to the visit numbers.

// Cloudflare adds a bot-detection script to every page on its way out, inline
// (Bot Fight Mode, JavaScript detections). It is not our code. Our Content
// Security Policy blocks it, which is right, but the browser reports it as an
// error. Only that is ignored (the Cloudflare analytics beacon was turned off
// on 2026-12-10 and would fail a test if it came back); the last test checks that the page has no inline
// script of our own, and it accepts only Cloudflare's, by its marker.
const isCloudflareInjection = (text: string) =>
  /inline/.test(text.replace(/[^a-z ]/gi, ""));

// Everything the browser reports as a problem while a test runs: console
// errors, uncaught exceptions and Content Security Policy violations.
const watchProblems = (page: Page) => {
  const problems: string[] = [];
  const add = (text: string) => {
    if (!isCloudflareInjection(text)) problems.push(text);
  };
  page.on("console", (message) => {
    if (message.type() === "error") add(`console error: ${message.text()}`);
  });
  page.on("pageerror", (error) => add(`uncaught error: ${error.message}`));
  page.on("requestfailed", (request) =>
    add(
      `request failed: ${request.method()} ${new URL(request.url()).origin}${new URL(request.url()).pathname} (${request.failure()?.errorText})`,
    ),
  );
  // The event is raised inside the page, so it is reported through a binding
  void page.exposeBinding("reportCspViolation", (_source, text: string) => {
    add(`CSP violation: ${text}`);
  });
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (
        window as unknown as { reportCspViolation: (text: string) => void }
      ).reportCspViolation(
        `${event.violatedDirective} blocked ${event.blockedURI}`,
      );
    });
  });
  return problems;
};

// The question cards in the list (not the topic or difficulty chips, which sit
// in lists that have a label)
const cards = (page: Page) =>
  page.locator('[aria-label="Questions"] ul:not([aria-label]) > li > button');

test("the home page loads question cards from the API", async ({ page }) => {
  const problems = watchProblems(page);

  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Questions",
  );
  // The status line shows the total only after the API answered
  await expect(
    page.locator('[aria-label="Questions"] p').first(),
  ).toContainText(/\d+ questions/);
  await expect(cards(page).first()).toBeVisible();
  expect(await cards(page).count()).toBeGreaterThan(1);
  expect(problems).toEqual([]);
});

test("opening a question shows its answer, and the address works on its own", async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto("/");

  await cards(page).first().click();

  await expect(page).toHaveURL(/\/questions\/\d+/);
  await expect(page.locator("article")).toBeVisible();
  // textContent, because the style shows titles in capitals
  const title = (await page.locator("article h2").first().textContent()) ?? "";
  expect(title).not.toBe("");

  // A shared link: the address opens the same question on a fresh load
  await page.reload();
  await expect(page.locator("article h2").first()).toHaveText(title);
  expect(problems).toEqual([]);
});

test("a topic filter and a search change the address", async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto("/");
  await expect(cards(page).first()).toBeVisible();

  const topic = page
    .getByRole("list", { name: "Topics" })
    .getByRole("button")
    .first();
  await topic.click();
  await expect(topic).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/[?&]tags=/);

  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page).not.toHaveURL(/[?&]tags=/);

  await page.getByRole("searchbox").fill("join");
  await expect(page).toHaveURL(/[?&]q=join/);
  expect(problems).toEqual([]);
});

test("the All questions grid opens", async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Show all questions" }).click();

  await expect(page).toHaveURL(/\/all/);
  await expect(
    page.getByRole("heading", { name: "All questions" }),
  ).toBeVisible();
  await expect(page.locator('a[href^="/questions/"]').first()).toBeVisible();
  expect(problems).toEqual([]);
});

// Read through the browser: Cloudflare answers a bare HTTP client from a
// datacenter address (GitHub's) with a 403, but not a real browser
test("the site is served with a Content Security Policy", async ({ page }) => {
  const response = await page.goto("/");
  if (!response) throw new Error("no response");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-security-policy"]).toContain(
    "default-src",
  );
  // The policy has no 'unsafe-inline': an inline script runs only if the policy
  // names it by its hash (the theme script does). Cloudflare's own, which the
  // policy blocks and is ignored above, is recognised by its marker. Any other
  // inline script would not run in production, so it fails here.
  const policy = response.headers()["content-security-policy"] ?? "";
  const allowedHashes = [...policy.matchAll(/'sha256-([^']+)'/g)].map(
    (match) => match[1],
  );
  const html = await response.text();
  const unexplained = [
    ...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi),
  ]
    .map((match) => match[1])
    .filter((code) => !code.includes("__CF$cv$params"))
    .filter(
      (code) =>
        !allowedHashes.includes(
          createHash("sha256").update(code).digest("base64"),
        ),
    );
  expect(unexplained).toEqual([]);
});

// INT-63: what search engines and chat apps read. All through the browser's own
// requests, which Cloudflare lets through (it answers a bare HTTP client from a
// datacenter address with a 403).
test.describe("search engines and share previews", () => {
  test("robots.txt allows the site and points to the sitemap", async ({
    page,
  }) => {
    const response = await page.goto("/robots.txt");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("text/plain");
    const text = (await response?.text()) ?? "";
    expect(text).toMatch(/^Allow: \/$/m);
    expect(text).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m);
  });

  test("sitemap.xml lists the questions", async ({ page }) => {
    const response = await page.goto("/sitemap.xml");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("xml");
    const xml = (await response?.text()) ?? "";
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(
      xml.match(/<loc>[^<]*\/questions\/\d+<\/loc>/g)?.length,
    ).toBeGreaterThan(1);
  });

  test("a question address has its own title, description and canonical link", async ({
    page,
  }) => {
    // The first question in the sitemap, whatever its id is
    const sitemap = await page.goto("/sitemap.xml");
    const id = /\/questions\/(\d+)<\/loc>/.exec(
      (await sitemap?.text()) ?? "",
    )?.[1];
    expect(id).toBeTruthy();

    const response = await page.goto(`/questions/${id}`);
    const html = (await response?.text()) ?? "";

    expect(response?.status()).toBe(200);
    // The raw HTML, before the app runs: what a crawler or a chat app reads
    expect(html).toMatch(/<title>[^<]+ · Questions I got asked<\/title>/);
    expect(html).toContain(`<link rel="canonical" href="`);
    expect(html).toMatch(
      new RegExp(`<link rel="canonical" href="[^"]*/questions/${id}"`),
    );
    expect(html).toMatch(
      /<meta property="og:title" content="[^"]+ · Questions I got asked"/,
    );
    expect(html).toMatch(/<meta name="description" content="[^"]{40,}"/);
  });

  test("an address that is not a page is a real 404", async ({ page }) => {
    const missing = await page.goto("/questions/2147483000");
    const unknown = await page.goto("/this-is-not-a-page");

    expect(missing?.status()).toBe(404);
    expect(unknown?.status()).toBe(404);
  });

  test("the old workers.dev address moves to the domain for good", async ({
    page,
  }) => {
    const response = await page.goto(
      "https://interview-questions-catalog.jonathanmonti.workers.dev/all",
    );

    // Playwright followed the redirect: it ended on the domain, and the first
    // answer was a permanent redirect
    expect(page.url()).toMatch(/^https:\/\/questions-i-got-asked\.dev\/all/);
    expect(response?.request().redirectedFrom()).not.toBeNull();
    expect(
      await response
        ?.request()
        .redirectedFrom()
        ?.response()
        .then((r) => r?.status()),
    ).toBe(301);
  });
});
