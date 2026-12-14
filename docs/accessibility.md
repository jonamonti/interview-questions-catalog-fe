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

## What a check cannot see

axe finds about a third of the possible accessibility problems. These need a
person, and are the rest of INT-66: a pass with the keyboard only, the screen
reader (VoiceOver), the contrast of the acid green in both themes beyond what axe
computes, and reduced motion.
