import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// axe on the main views, in both themes and on a phone. A serious or critical
// problem fails the check; the lesser ones (moderate, minor) are written in the
// report but do not stop a pull request. See docs/accessibility.md.

const TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

// The question cards at the bottom of the list overlap on purpose (the pile,
// design spec 5.1), which axe's "target size" rule reports for cards that are
// about 340 x 90 px. That rule is run on everything else; everything else is
// still checked on the cards.
const CARDS = '[aria-label="Questions"] ul:not([aria-label]) > li > button';

const check = async (page: Page) => {
  const everything = await new AxeBuilder({ page })
    .withTags(TAGS)
    .disableRules(["target-size"])
    .analyze();
  const targets = await new AxeBuilder({ page })
    .withRules(["target-size"])
    .exclude(CARDS)
    .analyze();
  const violations = [...everything.violations, ...targets.violations];

  const worst = violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  // Everything is listed, so a moderate problem is seen in the report
  const summary = violations.map(
    (violation) =>
      `${violation.impact}: ${violation.id} (${violation.nodes.length}) ${violation.help}`,
  );
  test.info().annotations.push({
    type: "axe",
    description: summary.join("\n") || "clean",
  });
  expect(
    worst.map((violation) => `${violation.id}: ${violation.help}`),
    `serious or critical problems:\n${summary.join("\n")}`,
  ).toEqual([]);
};

const views = [
  { name: "home", path: "/", wait: CARDS },
  { name: "a question", path: "/questions/32", wait: "article pre" },
  { name: "the grid", path: "/all", wait: 'a[href^="/questions/"]' },
  { name: "privacy", path: "/privacy", wait: "h1" },
];

const situations = [
  {
    name: "desktop, light",
    viewport: { width: 1280, height: 800 },
    scheme: "light" as const,
  },
  {
    name: "desktop, dark",
    viewport: { width: 1280, height: 800 },
    scheme: "dark" as const,
  },
  {
    name: "phone, light",
    viewport: { width: 390, height: 800 },
    scheme: "light" as const,
  },
];

for (const situation of situations) {
  test.describe(situation.name, () => {
    test.use({ viewport: situation.viewport, colorScheme: situation.scheme });

    for (const view of views) {
      test(`${view.name} has no serious or critical problems`, async ({
        page,
      }) => {
        await page.goto(view.path);
        await page.locator(view.wait).first().waitFor();
        // Let fades, fonts and lazy parts settle before looking
        await page.waitForTimeout(1200);
        await check(page);
      });
    }
  });
}
