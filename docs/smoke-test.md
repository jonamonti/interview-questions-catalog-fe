# Smoke test (INT-64)

CI checks the code before a deploy. The smoke test checks the **live site**
after one: a wrong environment variable, a Content Security Policy change or a
CORS mistake would otherwise be found by a visitor. It is a few
[Playwright](https://playwright.dev) tests in `smoke/smoke.spec.ts`.

## What it checks

| Test                    | What it proves                                                                   |
| ----------------------- | -------------------------------------------------------------------------------- |
| Home page               | The page loads and the API answers: the status line shows a total and cards show |
| Opening a question      | The answer shows, and the question address works on a fresh load (shared link)   |
| Topic filter and search | A topic and a search change the address; Clear removes the filter                |
| All questions grid      | The grid opens and lists links to questions                                      |
| Content Security Policy | The header is served, and the page has no inline script of our own               |

A second group (INT-63, `docs/seo.md`) checks what search engines and chat apps
read: `robots.txt`, `sitemap.xml`, a question's own title and canonical link in
the raw HTML, a real 404 for addresses that are not pages, and the permanent
redirect of the old workers.dev address.

Every browser test also fails on **any console error, uncaught error, failed
request or Content Security Policy violation**. That is how a wrong API address
or a blocked font is found.

The tests are read-only: they never write data, and they never accept the
visit-counting banner, so Google Analytics stays off and a run adds nothing to
the visit numbers.

## When it runs

`.github/workflows/smoke.yml`:

- **After every deploy.** Cloudflare reports its build to GitHub as a check run;
  when the one for `main` finishes successfully, the job starts.
- **Once a day** (09:17 UTC), to catch what is not a deploy: the API, DNS, a
  certificate, a Cloudflare setting.
- **By hand**: Actions, Smoke test, Run workflow. Put an address in the box to
  test a preview deploy; leave it empty for production.

A failed run keeps an artifact `smoke-failure` (14 days) with the HTML report,
the screenshot of each failed test and the trace. Open a trace with
`npx playwright show-trace <trace.zip>`; it shows every step, request and
console line.

## Run it yourself

```bash
npx playwright install chromium     # once; or use the Chrome you already have:
SMOKE_CHANNEL=chrome npm run smoke  # production
SMOKE_URL=https://some-preview.workers.dev npm run smoke
```

## What it ignores, and why

Cloudflare adds an **inline script** to every page: the bot detection of Bot Fight
Mode ("JavaScript detections", it contains `__CF$cv$params`). Our Content
Security Policy correctly blocks it, and the browser reports that as a console
error. It is not our code and nothing breaks, so the tests ignore exactly that.
An inline script of our own would still fail: the CSP test accepts only the one
with Cloudflare's marker. If you turn off JavaScript detections, remove
`isCloudflareInjection` from the spec.

The Cloudflare Web Analytics beacon (`static.cloudflareinsights.com`) was turned
off on 2026-12-10, because GA4 does the counting. It is not ignored: if it comes
back, a test fails.

Bot Fight Mode did not block the tests when run from a home connection. GitHub's
servers are a different kind of address, and Cloudflare may treat them as
automated. If the first runs in GitHub fail with a challenge page, add a narrow
Cloudflare skip rule for the smoke test (for example on a secret header that
`playwright.config.ts` sends) rather than turning Bot Fight Mode off.
