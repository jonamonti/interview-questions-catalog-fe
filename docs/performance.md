# Performance (INT-65)

What is measured, what was done, and what is left. Layout stability (the page
not jumping while it loads) is in `docs/design-spec.md`, "Layout stability and
landmarks".

## How to measure

- **Lighthouse** on the live site: `npx lighthouse https://questions-i-got-asked.dev/
--form-factor=mobile` (and `--preset=desktop`). Run it twice: one run varies.
- **The size of each file:** `npm run build`, then compress each file in
  `dist/assets` (gzip is what counts; the numbers below are gzip).
- **What is in a file:** build with `npx vite build --sourcemap --outDir /tmp/x`
  and open it with `npx source-map-explorer /tmp/x/assets/index-*.js`.

## First-load JavaScript

| Date       | File                                         | Size (gzip) |
| ---------- | -------------------------------------------- | ----------- |
| 2026-12-10 | `index-*.js` (everything but Matter.js)      | 233 KiB     |
| 2026-12-12 | `index-*.js` (what the first page needs)     | **133 KiB** |
|            | `QuestionBody-*.js` (Markdown, loaded later) | 100 KiB     |
|            | `matter-*.js` (desktop empty panel only)     | 25 KiB      |

Of the 740 KiB (raw) that was in one file, react-dom was 202 KiB, highlight.js
156 KiB, react-router 93 KiB, and the Markdown parsers (micromark, mdast, hast) a
large part of the rest. Only an open answer needs highlight.js and the Markdown
parsers.

## What was done

- **The answer's text is a separate file** (`src/components/QuestionBody/`). The
  question page shows the title and topics at once and draws the text when that
  file is there (a skeleton shows meanwhile). The app asks for the file **when
  the visitor first uses the page** (mouse move, touch, wheel or key), so the
  first click rarely waits, and **after 10 seconds** for a visitor who does
  nothing. Not when the connection is set to save data (`src/App.tsx`). It is
  never part of the first load: a first version prefetched it 2.5 seconds after
  the page loaded, and Lighthouse counted it as 100 KiB transferred and unused,
  which is also what a budget would have measured.
- **Matter.js is not loaded on a phone**: it is its own file, asked for only by
  the empty answer panel, which phones do not show (checked in a browser).
- **The theme script is written into `index.html`**, no longer a separate
  blocking request before the first paint. The Content Security Policy still
  forbids inline scripts: it names this one by its hash. `vite.config.ts`
  computes the hash and `scripts/assert-csp-scripts.mjs` fails the build if the
  page has an inline script the policy does not name (or the hash matches
  nothing). The smoke test checks the same on the live site.
- **The main font is preloaded** (INT-65, first step), and the placeholders match
  the real chips, so the page does not jump (`docs/design-spec.md`).

## Tried and dropped

Registering fewer languages for the code highlighter (6 instead of 37) saved
nothing: `rehype-highlight` imports its full default set whatever options it is
given. A real saving needs a small plugin on `lowlight` instead (about 30 KiB
gzip, in the file that loads later).

## Lighthouse in CI (INT-65)

The `lighthouse` job in `.github/workflows/ci.yml` runs on every pull request:
`ci/lighthouse.mjs` measures the home page, the grid and a question page, on a
mobile and on a desktop setting, **3 times each, and judges the median**. It
fails the pull request when a number goes past a budget in
`ci/lighthouse-budgets.json`:

| Budget (mobile)        | Limit                                | Live site 2026-12-12 |
| ---------------------- | ------------------------------------ | -------------------- |
| Performance            | at least 88 (desktop: 95)            | 93-95 (99-100)       |
| Accessibility, SEO     | at least 95                          | 96-100, 100          |
| Layout shift (CLS)     | at most 0.1                          | 0.05-0.07            |
| JavaScript transferred | at most 190 KiB (question page: 290) | 168 KiB              |

It runs on the same local copy as the accessibility checks (the built site served
by the Worker, the API replaced by `ci/mock-api.mjs`; see `docs/accessibility.md`),
so a result depends on the code and not on the network. The build turns the two
optional integrations on with dummy values so that the JavaScript is the same as
production's. Run it yourself:

```bash
VITE_API_URL=http://127.0.0.1:8788 VITE_GTM_ID=GTM-XXXXXXX \
  VITE_SENTRY_DSN=https://public@o0.ingest.sentry.io/0 npm run build
CHROME_PATH="/path/to/chrome" npm run lighthouse   # without it, Playwright's Chromium
```

**What the first runs in GitHub taught.** The numbers on GitHub's (Linux) machines
differed from a Mac's, and one difference was a real bug: the desktop grid page
showed a layout shift of **0.35**, never seen locally. The topic list scrolls
sideways; on Windows and Linux its scrollbar takes about 12 px, and it only
appeared once the real topics overflowed, so everything below moved (on a Mac the
scrollbar floats and takes no room). The list is now always a scrolling box. It
would have hit Windows visitors too (the runner prints, for a page over the
shift budget, the before and after rectangle of each element that moved, and
saves the screenshots Lighthouse took, in the `lighthouse-results` artifact).

A budget is raised on purpose, in the pull request that needs it, with the reason.
A run on a shared machine varies by a few points: if a pull request fails by a
point or two with no change that explains it, run the job again before changing
a budget.

## Left on INT-65

- The highlighter's size (above), if it matters.
- Real visitors' Core Web Vitals (LCP, INP, CLS).
