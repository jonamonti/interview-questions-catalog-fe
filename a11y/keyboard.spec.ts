import { expect, test, type Page } from "@playwright/test";

// Using the site with the keyboard only (INT-66). axe cannot see these: they are
// about where the focus goes, not about how an element is marked up.

const CARDS = '[aria-label="Questions"] ul:not([aria-label]) > li > button';

const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    return {
      text: (
        element.getAttribute("aria-label") ||
        (element as HTMLElement).innerText ||
        ""
      )
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 40),
      // Something draws the focus: an outline or a shadow
      hasRing:
        (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) ||
        style.boxShadow !== "none",
      insideList: !!element.closest("#questions"),
      insideAnswer: !!element.closest("article"),
    };
  });

test.use({ viewport: { width: 1280, height: 800 } });

test("the first tab stop is a link that skips the filters", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(CARDS).first().waitFor();

  await page.keyboard.press("Tab");
  const skip = await focused(page);
  expect(skip?.text).toBe("Skip to the questions");
  expect(skip?.hasRing).toBe(true);
  // It is shown while it has focus
  await expect(
    page.getByRole("link", { name: "Skip to the questions" }),
  ).toBeInViewport();

  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  // The next stop is a question card, not one of the 46 topics
  const next = await focused(page);
  expect(next?.insideList).toBe(true);
});

test("every tab stop on the home page shows where the focus is", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(CARDS).first().waitFor();

  const withoutRing: string[] = [];
  // 70 is more than there are stops (the skip link, the controls, the topics,
  // the cards); focus leaves the page at the end
  for (let stop = 0; stop < 70; stop += 1) {
    await page.keyboard.press("Tab");
    const current = await focused(page);
    if (!current) break;
    if (!current.hasRing) withoutRing.push(current.text);
  }
  expect(withoutRing).toEqual([]);
});

test("after moving to another answer with the keyboard, the focus stays in the answer", async ({
  page,
}) => {
  await page.goto("/questions/32");
  await page.locator("article pre").first().waitFor();

  const titleBefore = await page.locator("article h2").first().innerText();
  const nextLink = page.locator("article nav a").last();
  await nextLink.focus();
  await page.keyboard.press("Enter");

  // Wait until the new answer is really on screen (the old one fades out first),
  // then look: checking at once would find the focus still on the pressed link
  await expect(page.locator("article h2").first()).not.toHaveText(titleBefore);
  await page.locator("article pre").first().waitFor();
  await page.waitForTimeout(700);

  // The pressed link was replaced with the new answer: the focus must not have
  // fallen back to the top of the page
  const after = await focused(page);
  expect(
    after?.insideAnswer,
    `focus is on: ${after?.text ?? "the page (nothing)"}`,
  ).toBe(true);
});

test("the close button of the grid is within a few tab stops", async ({
  page,
}) => {
  await page.goto("/all");
  await page.locator('a[href^="/questions/"]').first().waitFor();

  let reached = false;
  for (let stop = 0; stop < 6 && !reached; stop += 1) {
    await page.keyboard.press("Tab");
    reached = (await focused(page))?.text === "Back to the list";
  }
  expect(reached).toBe(true);
});
