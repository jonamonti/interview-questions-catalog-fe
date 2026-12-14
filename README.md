# Interview Questions Catalog: Frontend

React + TypeScript + Vite app for browsing the interview questions catalog.
It reads data from the [backend API](https://github.com/jonamonti/interview-questions-catalog-be).

**Live site:** [questions-i-got-asked.dev](https://questions-i-got-asked.dev/?utm_source=github&utm_medium=referral&utm_campaign=job-search-2026&utm_content=readme-fe)

## Prerequisites

- Node.js 22+
- npm
- The backend running locally (see below)

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

## Environment variables

| Variable          | Default                             | Description                                                                                                      |
| ----------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`    | `http://localhost:3000`             | Base URL of the backend API (no trailing slash)                                                                  |
| `VITE_SITE_URL`   | `https://questions-i-got-asked.dev` | Optional. The address the site is shared at, used in the share-preview tags (no trailing slash)                  |
| `VITE_SENTRY_DSN` | none (error tracking off)           | Optional. The Sentry project's DSN. It is public by design, so it may be a build variable (see "Error tracking") |

Vite only exposes variables that start with `VITE_` to the browser, and they end
up in the public bundle. Never put secrets in them. The app only reads data, so
it does not need the API key. `.env` is git-ignored; `.env.example` is the
committed template.

## Running with the backend

The backend allows requests from `http://localhost:5173` by default (its
`CORS_ORIGINS` variable). If something else is already using port 5173, Vite
picks another port and the browser will block the API calls. Stop the other
process, or add the new origin to `CORS_ORIGINS` in the backend `.env`.

From the backend repo:

```bash
npm run db:up      # start Postgres
npm run dev        # start the API on port 3000
npm run db:seed    # optional: load dummy questions
```

## Scripts

| Command              | What it does                         |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Start the dev server with hot reload |
| `npm run build`      | Type-check and build to `dist/`      |
| `npm run preview`    | Serve the production build locally   |
| `npm run typecheck`  | Type-check without emitting files    |
| `npm run lint`       | Lint with ESLint                     |
| `npm run format`     | Format with Prettier                 |
| `npm run smoke`      | Smoke tests against the live site    |
| `npm test`           | Tests (Vitest), one run              |
| `npm run test:watch` | Tests again after every change       |
| `npm run a11y`       | Accessibility checks (axe) locally   |
| `npm run lighthouse` | Lighthouse against the budgets       |

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on
every pull request: `npm audit`, `npx prettier --check .`, lint, typecheck, build
and the tests (`npm test`). If any step fails, the check on the pull request
turns red. Run the same commands locally before pushing.

A second job, `a11y`, runs axe on a local copy of the site on every pull request
(`docs/accessibility.md`). A second workflow, `smoke.yml`, tests the live site with a browser after every
deploy and once a day. See `docs/smoke-test.md`.

## Tests

`npm test` runs every test once with [Vitest](https://vitest.dev) (it reuses the
Vite setup, so imports, JSX and CSS modules work as in the app). `npm run
test:watch` runs them again after every change. A test file sits next to the code
it tests and is called `*.test.ts` or `*.test.tsx`.

- **What is used:** jsdom (a browser-like page), React Testing Library (find what a
  visitor sees, by role or label, never by CSS class), `user-event` (clicks and
  typing), `jest-dom` (readable checks such as `toBeInTheDocument`) and MSW (Mock
  Service Worker) for the API.
- **No test calls the real API.** The API address is `http://api.test` in tests,
  and `src/test/server.ts` answers it. A test says what the API returns with
  `server.use(http.get(...))`; a request nothing answers fails the test
  (`src/test/server.test.tsx` checks that guard).
- **Rendering:** `renderWithProviders(<Component />, { route })` in
  `src/test/render.tsx` wraps a component in a fresh query client (no retries, so a
  failure shows at once) and a router that lives in memory.
- **Whole screens:** `src/test/AppRoutes.tsx` has the app's pages with the same
  addresses as `router.tsx` and shows the current address (`LocationProbe`), so a
  test can click a card and check the URL. `serveCatalog(questions)` in
  `src/test/api.ts` answers the whole read API (list with filters and pages, one
  question, topics, difficulties) from a list of questions.
- **What jsdom lacks:** `src/test/browser.ts` adds `matchMedia` (a test says what is
  true with `setMedia`), `ResizeObserver`, `scrollTo`, a tall scroll area (without
  layout, the card pile would hide most cards) and no canvas. The cards slide in
  one by one, so a test waits for the number of cards it expects.
- **Without a browser page:** a test file that needs none (the Worker, the text
  helpers) starts with `// @vitest-environment node`.
- Tests are type-checked by `tsconfig.test.json` (part of `npm run typecheck`).
- The smoke test and the accessibility checks are separate (Playwright):
  `docs/smoke-test.md`, `docs/accessibility.md`.

## Editor setup

The repo includes VS Code settings that format with Prettier and apply ESLint
fixes on save. Install the recommended extensions when VS Code offers them
(Prettier and ESLint).

## Project structure

```
src/
  main.tsx      entry point, mounts the router
  router.tsx    route table (React Router)
  App.tsx       app shell, renders the matching page
  config.ts     reads environment variables
  pages/        one component per route, each with its CSS Module
  components/   shared components, one folder each (component + CSS Module)
  styles/       global CSS: tokens.css (colours, fonts) and base.css (reset)
```

## Styling

Styling is plain CSS plus CSS Modules, following `docs/design-spec.md`.

- **`src/styles/tokens.css`:** the design tokens as CSS custom properties. Dark
  is the default; the light values apply under `:root[data-theme="light"]`.
  Components use `var(--...)`, never hex values.
- **`src/styles/base.css`:** the reset, body styles, the global focus ring,
  themed selection and caret, and the `prefers-reduced-motion` rule.
- **`*.module.css`:** styles for one component, next to its `.tsx`. Class names
  are scoped to the component.

## Share preview and icons

`index.html` has the Open Graph and Twitter tags that make a shared link show a
card (title, description and the image `public/og-image.png`, 1200x630). All the
pages of the site share this one preview. The tags need the full address of the
site, which comes from `VITE_SITE_URL` at build time (see `vite.config.ts`), so
changing the domain is one build variable (done for INT-59). The tab icon is
`public/favicon.svg` (with a 32px PNG fallback), and `public/apple-touch-icon.png`
is the 180px icon for a phone's home screen.

## Search engines and share previews

A Worker (`worker/index.ts`) gives each question its own title, description and
canonical link in the HTML, serves `robots.txt` and `sitemap.xml`, answers real
404s and redirects the old workers.dev address to the domain. See
`docs/seo.md`. Run the unit tests with `npm test`.

## Security

Found a security problem? See [`SECURITY.md`](SECURITY.md) for how to report it
privately. The same contact is served at `/.well-known/security.txt`
(`public/.well-known/security.txt`); renew its `Expires` date every year.

### Content Security Policy

`public/_headers` sends an enforcing `Content-Security-Policy`: scripts, styles,
fonts and images only from the site itself (images also `data:`), requests only
to the site and the API, no plugins, no framing. `%API_ORIGIN%` is replaced at
build time from `VITE_API_URL`, and the build fails without it.

Rules that follow from it:

- **No inline scripts or styles, with one exception.** The theme script
  (`src/theme/theme-init.js`, blocking, no `defer`) is written into `index.html`
  at build time so the first paint does not wait for one more request, and the
  policy allows that one script by its hash (`%THEME_SCRIPT_HASH%`, computed in
  `vite.config.ts`). `scripts/assert-csp-scripts.mjs` fails the build if the page
  has any other inline script, or if the hash does not match. CSS comes from CSS
  Modules: do not add `style="..."` attributes in markup or `<style>` tags.
- **Fonts are self-hosted** (`@fontsource-variable/*`); never link Google Fonts.
- **Images in answers** may only be same-origin or `data:`. An answer that links
  an image on another site will be blocked: put the file in `public/` instead.
- A new API or other host must be added to `connect-src` (or the relevant
  directive) in `_headers`. The error tracking host is added by the build (see
  below).

To see what a change would break, switch the header name to
`Content-Security-Policy-Report-Only` locally and read the browser console.

## Error tracking (Sentry)

Without it, a JavaScript error in a visitor's browser would go unnoticed.
Errors are sent to [Sentry](https://sentry.io) (free Developer plan). It is off
unless `VITE_SENTRY_DSN` is set at build time, so development and the CI build
send nothing.

**What the code does** (`src/monitoring/`, `src/components/ErrorScreen/`):

- **Only errors.** No performance tracing and no session replay. The SDK's
  anonymous session pings (a random id, the release and the environment) stay
  on: they give "crash-free sessions per release".
- **Nothing personal.** This SDK version collects user info, cookies, headers
  and URL query parameters unless told not to, so `Sentry.init` turns every one
  off (`dataCollection`). A visitor's search lives in the query string, so
  `scrub.ts` also removes the query string from the page address and from the
  addresses in breadcrumbs, as a second line of defence. Errors from browser
  extensions and harmless `ResizeObserver` notices are dropped. Two settings
  live on Sentry's side, so they are not in the code: **Prevent Storing of IP
  Addresses** (Settings, Security & Privacy, an organisation setting; turned on
  and checked on 2026-12-08) keeps the visitor's address out of the event.
  Sentry still derives a coarse location (a city and country, for example
  "Salta, Argentina") from the address before discarding it, and shows it in
  the event's Geography; no IP, no user and no search text are stored. To drop
  the location too, Advanced Data Scrubbing rules could remove `user.geo`
  fields (not set up, and untested).
- **No white page.** A crash under a route shows "Something broke" with a
  Reload button (`RouteError`); an unknown address shows "That page doesn't
  exist" (and is not reported); an error outside the router is caught by
  `Sentry.ErrorBoundary` in `main.tsx`.
- **Release and environment.** Every event carries the commit that was built
  (`WORKERS_CI_COMMIT_SHA` in Cloudflare's build, `GITHUB_SHA` in Actions) and
  `production` or `development`.
- **Readable stack traces.** When the build has `SENTRY_AUTH_TOKEN`,
  `SENTRY_ORG` and `SENTRY_PROJECT`, it makes source maps, uploads them to
  Sentry and **deletes them** from `dist`. `scripts/assert-no-sourcemaps.mjs`
  runs after the build and fails it if a map, or a pointer to one, is left, so
  the deploy stops instead of publishing the TypeScript source. Without those
  variables no maps are made at all. If the upload itself fails (an expired
  token, a Sentry outage), the maps are still deleted and the deploy still goes
  out, so an outage at Sentry never blocks the site; the only trace is a
  `[sentry-vite-plugin] Error` line in the Cloudflare build log, and stack traces
  in Sentry come out minified. Look there if they do.
- **Content Security Policy.** The browser sends events straight to Sentry, so
  the host of the DSN is added to `connect-src` by the build (`%SENTRY_ORIGIN%`
  in `public/_headers`; nothing is added when tracking is off). The other option
  was a tunnel through the site's own domain, which needs a server-side relay
  and the site is static assets only. The cost of the chosen way: some ad
  blockers drop the events.

**Build variables in Cloudflare** (Settings, Variables and secrets, in the
**Build** section):

| Variable            | Kind   | What                                                                                                     |
| ------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| `VITE_SENTRY_DSN`   | plain  | The project's DSN (public)                                                                               |
| `SENTRY_ORG`        | plain  | The organisation's slug                                                                                  |
| `SENTRY_PROJECT`    | plain  | The project's slug                                                                                       |
| `SENTRY_AUTH_TOKEN` | secret | An organisation token that can upload source maps. Type it only in Cloudflare, never in a file or a chat |

**Blockers:** some ad and privacy blockers refuse the connection to Sentry's
host, so those visitors' errors are lost. It was seen on 2026-12-08: the owner's
normal Chrome profile blocked even a request from `example.com`, while a phone
on mobile data worked. If it turns out to lose many events, the alternative is
a tunnel through the site's own domain (a small relay in a Cloudflare Worker).

**Check it works in production:** open `/sentry-test`. It always crashes: you
should see the fallback screen, and within a minute an issue in Sentry named
"Sentry test error (INT-61)" with a readable stack trace (file names and lines of
the original TypeScript) and the release of the deployed commit. The page adds
no risk: the DSN is public, so anyone could already send events without it.

**Alerts:** in Sentry, Alerts, the default rule emails the owner when a new
issue appears. Keep it.

## Analytics

Visits are counted with Google Analytics 4 through Google Tag Manager, **only
after the visitor accepts** in a small banner. Before that, nothing is loaded
from Google and no cookie is set. It is off in development and in any build
without `VITE_GTM_ID`. The page views leave out the visitor's search text. The
visitor-facing note is the `/privacy` page, linked from the bottom of the list and
of the grid; it is also where a visitor can change their answer.

Besides pages it sends six product events (which question opens and from where, searches with how many results they found, filters, view and theme switches, load more); they are listed in the same document and on the privacy page.

Links to the site that you share (LinkedIn, the CV, GitHub, messages) are tagged with `utm_` values so the visits can be told apart: the convention and the ready links are in [`docs/utm-links.md`](docs/utm-links.md).

The decision, how it works, the CSP hosts (and what not to put in the Tag Manager
container) and the Google setup steps are in [`docs/analytics.md`](docs/analytics.md).
