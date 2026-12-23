# Search engines and share previews (INT-63)

The site is a single-page app: every address gets the same `index.html`. Left
like that, a shared link to one question would show the same title and preview as
every other page, and a crawler would see one page with one title. A small
**Worker** in front of the static files fixes that.

## What the Worker does (`worker/index.ts`)

It runs for every page address (not for the build's files in `/assets/`, which go
straight to the static files; see `run_worker_first` in `wrangler.jsonc`).

| Address                                                       | What it answers                                                                                                                                                  |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/questions/<id>`                                             | The app's page with this question's own `<title>`, description, `og:` and `twitter:` tags and canonical link, from the API. A question that does not exist: 404. |
| `/`, `/all`, `/privacy`                                       | The app's page with the title, description and canonical link of that page                                                                                       |
| `/robots.txt`, `/sitemap.xml`                                 | Built by the Worker. The sitemap lists the pages and every question (with the day it last changed) and is kept for an hour                                       |
| anything else that is not a file                              | The app's page with a real **404** (crawlers and scanners see "not found", visitors see the app's own page)                                                      |
| a file that does not exist (`/wp-login.php`)                  | A real 404                                                                                                                                                       |
| `interview-questions-catalog.jonathanmonti.workers.dev` (old) | A permanent **301** to the domain, same path and query                                                                                                           |

Other things it does:

- **Preview deploys** (other hosts) get `X-Robots-Tag: noindex`, so a pull
  request's preview address is never found on Google. Their canonical link still
  points to the domain.
- **If the API is down or slow** (3 seconds), a question address answers with the
  normal page and the generic text, but with **its own** canonical link, so Google
  does not fold the question into the home page. The sitemap answers 503 with
  `Retry-After` and is tried again later.
- **No script is added.** The Worker only changes text and attributes with
  `HTMLRewriter`, so the Content Security Policy in `public/_headers` stays as it
  is (the headers of the static files are kept on the rewritten page).
- The description of a question is the plain text of its first paragraph, cut at
  a word near 155 characters (`src/seo/meta.ts`).

## In the app

`src/hooks/usePageMeta.ts` sets the tab's title and description for the page on
screen, with the same texts, so a move inside the app changes the title like a
move between two pages (the browser tab, history, and what a screen reader says
on a page change). The texts are shared with the Worker in `src/seo/meta.ts`, and
a test checks that `index.html` says the same as the code.

## Settings that must match

`wrangler.jsonc` has `SITE_URL` and `API_URL` as plain variables for the Worker.
They are the same as the `VITE_SITE_URL` and `VITE_API_URL` build variables in
Cloudflare: change both places if the domain or the API address changes. The old
host is a constant at the top of `worker/index.ts`.

## The Worker's secret (`ORIGIN_SECRET`)

The API only answers calls that carry the origin secret (`x-origin-secret`, see
the backend's `docs/production-security.md`). Cloudflare adds it to calls that
come in from the internet, but **not** to a call made by a Worker: right after
INT-63 went live, question pages had the generic text and `sitemap.xml` a 503,
and `curl -I` showed `x-seo-api: 403`. So the Worker adds the header itself
(`worker/api-headers.ts`), from a **Worker secret**:

1. Cloudflare, Workers & Pages, this Worker, Settings, **Variables and secrets**,
   Add, type **Secret**, name `ORIGIN_SECRET`, value the same as the API's
   `ORIGIN_SECRET` on Render. Deploy.
2. Never put the value in a file or in a chat. A secret survives deploys (the
   `vars` in `wrangler.jsonc` are only the plain ones).
3. Check: `curl -I https://questions-i-got-asked.dev/questions/31` has no
   `x-seo-api` header, and the page has the question's own title. If the secret
   is wrong or missing, the header says `403` again.

Locally, put it in a `.dev.vars` file (git-ignored) as `ORIGIN_SECRET=...`.

## Why a page may have the generic text

`x-seo-api` on a page or on the sitemap's 503 says why the Worker could not read
the API: a status (`403` is the secret, `404` is a missing question), `timeout`,
`network`, `no-title`, `bad-json` or `no-list`. `cf-mitigated` after the status
means a Cloudflare challenge.

## Tests

- `npm test` (Vitest, see the README): tests of the routes, the robots and
  sitemap text, and the title and description helpers (`worker/routes.test.ts`,
  `src/seo/meta.test.ts`). They run in CI.
- The smoke test (`docs/smoke-test.md`) checks `robots.txt`, the sitemap, a
  question's own title and canonical link in the raw HTML, a real 404, and the
  redirect of the old address, on the live site after every deploy.
- Locally: `npm run build`, then `npx wrangler dev`, and open
  `http://127.0.0.1:8787/questions/31`.

## Google Search Console (done by hand)

1. Open [Search Console](https://search.google.com/search-console) and add a
   **Domain** property: `questions-i-got-asked.dev`.
2. Google shows a **TXT record**. Add it in Cloudflare (or let Google's "Start
   verification" do it: it asks Cloudflare to add the same record, and replaces an
   identical one you added by hand): DNS, Records, Add record,
   type `TXT`, name `@`, content as shown. Back in Search Console, **Verify**.
3. **Sitemaps**: add the **full address**, `https://questions-i-got-asked.dev/sitemap.xml`
   (on a Domain property a bare `sitemap.xml` gives "Invalid sitemap address"). It should show "Success" and the number of
   pages found (the questions, plus 3).
4. **URL inspection**: paste a question address and request indexing. After a few
   days, **Pages** shows which are indexed, and **Performance** shows the Google
   searches that bring people in.

Indexing takes days to weeks; a new small site is not shown for most searches at
first. Search Console tells you why a page is not indexed.

## Not done: structured data

`FAQPage` or `QAPage` JSON-LD was optional in the ticket. Google limits FAQ rich
results to well-known government and health sites, and `QAPage` is meant for pages
where visitors post answers, so neither would bring a rich result here. It can be
added later as a JSON data block (which the Content Security Policy does not
block), but the smoke test's "no inline script of our own" check would need to
allow it.
