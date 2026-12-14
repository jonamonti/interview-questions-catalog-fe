# Accessibility checks (INT-66)

## What runs in CI

The `a11y` job in `.github/workflows/ci.yml` runs [axe](https://github.com/dequelabs/axe-core)
on every pull request, next to the `check` job. A **serious or critical** problem
fails the pull request; a moderate or minor one is written in the report
(`axe` annotation of each test) and does not.

It looks at the main views, in light and dark on a desktop and in light on a
phone (390 px wide): the home page, a question (with tables and code), the grid,
and the privacy page. 12 checks in all (`a11y/axe.spec.ts`), with the rules of
WCAG 2.0, 2.1 and 2.2 level A and AA and axe's best practices.

## How it runs: a local copy, not the live site

The result must depend on the code, not on the network or a sleeping API. So CI
builds the site against a **mock API** and serves it with the Worker, locally:

- `ci/mock-api.mjs`: a small server with the same answers as the real API (paging,
  topics, difficulty, search, 404), serving the public catalog from `ci/fixtures/`.
- `npx wrangler dev`: the built site and the Worker, as in production, including
  the Content Security Policy headers.
- `playwright.a11y.config.ts` starts both and runs the tests.

The fixtures are a copy of the catalog. Refresh them when the catalog has changed
enough to matter: `node ci/capture-fixtures.mjs`. A new question does not break
anything; a new kind of content (a new table or code language) is a reason to
refresh.

## Run it yourself

```bash
VITE_API_URL=http://127.0.0.1:8788 npm run build   # the policy must name the mock API
SMOKE_CHANNEL=chrome npm run a11y                    # your Chrome; CI downloads Chromium
```

## The one rule that is run differently

axe's `target-size` rule reports the question cards at the bottom of the list,
because the next card overlaps them by design (the pile, design spec 5.1; the
cards are about 340 x 90 px). The test runs `target-size` on the whole page
**except those cards**, and runs every other rule on everything, cards included.

## Keyboard (a11y/keyboard.spec.ts)

axe checks how things are marked up, not where the focus goes. Four more checks
in the same job:

- the **first tab stop is "Skip to the questions"**, shown while it has focus; it
  jumps over the filters (about 50 topics) to the list, and the next Tab is a
  question card (WCAG 2.4.1). Without it, a keyboard user pressed Tab 54 times to
  reach the first card. The grid page has the same link.
- **every tab stop shows where the focus is** (an outline or a shadow);
- **after moving to another answer with the Next link, the focus stays in the
  answer**: the link that was pressed is replaced, and the focus used to fall to
  the top of the page. The new answer's heading takes it, but only when it was
  lost (`QuestionDetail.tsx`);
- the grid's close button is within a few tab stops.

The focus test was checked to fail without the fix ("focus is on: the page").

## Reduced motion

With the system setting on, no animation or transition of 150 ms or more runs
(23 do with normal motion: the pulsing placeholders, the fades, the colour
changes). Measured with `document.getAnimations()` while opening a question,
switching the theme and opening the grid.

## The manual pass (VoiceOver), about 15 minutes

Needs a person. On a Mac: Cmd+F5 turns VoiceOver on (and off); VO = Control+Option.
On an iPhone: Settings, Accessibility, VoiceOver. Use Safari, with the live site.

1. **The home page.** Open it. VoiceOver reads the title of the page. Move through
   the page (VO+Right arrow). Expected: a landmark called "Questions", a search
   field, the topics as buttons that say whether they are pressed, the difficulty
   buttons, then the questions.
2. **Skip link.** Press Tab once (Mac, with "Press Tab to move..." as usual): it
   reads "Skip to the questions". Press Return: the next Tab lands on a question.
3. **Open a question** (Return on a card). Expected: the answer area is announced
   once, not read in full twice. Note whether it reads the whole answer at once
   or only the new title.
4. **Inside an answer.** VO+Right arrow through the title, the topics, the first
   paragraph, a code block (it should be announced as a group named "sql code" or
   similar, and be reachable) and a table ("Table 2 of 4, scrolls sideways").
5. **Next.** Go to the Next link and press Return. Expected: VoiceOver reads the
   new title and you are in the answer, not back at the top of the page.
6. **The grid** ("Show all questions"): the tiles are links with the question's
   title; the close button is "Back to the list".
7. **A slow load.** In Safari's Develop menu (or Chrome's DevTools) throttle the
   network, reload, and listen: the typed phrases ("Waking up the server...")
   should be announced once each, never letter by letter.
8. **Anything odd**: a button with no name, text read twice, a control you
   cannot reach. Write down what it said and where.

## What a check cannot see

axe finds about a third of the possible accessibility problems. A person is
needed for the rest, above all for the screen reader pass above, and for the
contrast of the acid green in both themes beyond what axe computes (axe passes
the six views in light and dark).
