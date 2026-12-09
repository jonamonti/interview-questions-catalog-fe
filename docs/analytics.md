# Analytics (INT-60)

How visits are counted, why this way, and what to set up in Google's tools. The
code is in `src/analytics/`, `src/components/ConsentBanner/` and
`src/pages/PrivacyPage.tsx`; the visitor-facing text is the `/privacy` page.

## Decision

**Google Analytics 4 through Google Tag Manager, with Consent Mode v2 in its
"basic" form** (decided 2026-12-09). It was chosen over the privacy-first tools
on purpose: GA4 with Tag Manager, consent handling and an event plan is what
clients ask for, so building it properly here is practice for that work.

|                        | GA4 + Tag Manager (chosen) | Cloudflare Web Analytics | Plausible / Umami           |
| ---------------------- | -------------------------- | ------------------------ | --------------------------- |
| Cookies                | Yes, so it needs consent   | No                       | No                          |
| Custom events (INT-67) | Yes                        | Limited                  | Yes                         |
| Retention              | 2 to 14 months (set to 14) | Short                    | Plan or self-host dependent |
| Cost                   | Free                       | Free                     | Paid, or self-hosted        |
| Ad blockers            | Many block it              | Fewer                    | Fewer                       |
| CSP                    | Three Google hosts added   | Small                    | Small                       |
| Market skill           | Highest                    | Low                      | Growing                     |

Costs accepted: the site is no longer cookie-free, a consent banner is needed,
the CSP trusts Google's hosts, and some visits are lost to blockers and to
visitors who decline.

## How it works

- **Nothing before consent.** Until the visitor clicks Accept, no Google script is
  loaded, no request is made and no cookie is set ("basic" Consent Mode). The
  answer is kept in the browser's local storage (`analytics-consent`).
- **After Accept:** the code sets the consent default (everything denied), grants
  `analytics_storage` only (never ads), then loads
  `https://www.googletagmanager.com/gtm.js?id=<VITE_GTM_ID>`. The loader is a
  bundled module, not an inline snippet, so the CSP needs no `'unsafe-inline'`.
- **Page views.** The site is a single-page app, so the code pushes a
  `spa_page_view` event to the data layer on every route change, with
  `page_path`, `page_location` and `page_title`. The location **has the `q`
  parameter removed** (it is what the visitor searched for); topic, difficulty and
  match filters stay, so a filtered list is its own page view. Typing in the
  search box changes the URL but not the cleaned address, so it does not count
  again.
- **Decline or take it back** (the `/privacy` page): consent is updated to
  denied and the `_ga` and `_ga_*` cookies are removed.
- **Off in development** and in any build without `VITE_GTM_ID`: nothing is sent
  and the banner does not appear.

## CSP

The build adds Google's list for GA4 without ads, only when `VITE_GTM_ID` is set
([Google's guide](https://developers.google.com/tag-platform/security/guides/csp)):

- `script-src`: `https://www.googletagmanager.com`
- `img-src`: `https://www.googletagmanager.com https://*.google-analytics.com`
- `connect-src`: `https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com`

This works with **no `'unsafe-inline'` and no `'unsafe-eval'`** as long as the
container uses only built-in features. **Do not add Custom HTML tags or Custom
JavaScript variables** to the container: they need `'unsafe-inline'` or a nonce
and `'unsafe-eval'`, and the policy would have to be loosened. Tag Assistant's
Preview mode needs extra hosts (`tagmanager.google.com`, `ssl.gstatic.com`,
`www.gstatic.com`, `fonts.googleapis.com`, `fonts.gstatic.com`), which the site
does not allow: check with GA4's Realtime report and DebugView instead, or test a
build with the Preview hosts added on your own machine.

## Setup (the owner's part)

**1. GA4** (analytics.google.com)

1. Create a property and a **Web** data stream for `https://questions-i-got-asked.dev`.
   Copy the **Measurement ID** (`G-XXXXXXXXXX`).
2. In the data stream's **Enhanced measurement**, open the settings (gear) and
   turn **off** "Page changes based on browser history events". The site sends its
   own page views; leaving it on would count each one twice.
3. Admin, Data collection and modification, **Data retention**: set event data
   retention to **14 months** (the default is 2; the privacy page says 14).
4. Admin, Data collection: leave **Google signals** off, and do not link Google Ads.
5. Optional: a data filter for internal traffic, so your own visits are not
   counted.

**2. Tag Manager** (tagmanager.google.com)

1. Create an account and a **Web** container. Copy the container ID (`GTM-XXXXXXX`).
2. Admin, Container settings: tick **Enable consent overview**.
3. **Variables:** three _Data Layer Variables_, named `page_path`, `page_location`
   and `page_title` (the Data Layer Variable Name is the same word).
4. **Triggers:** one _Custom Event_ with Event name `spa_page_view`.
5. **Tags:**
   - A **Google tag** with your Measurement ID, trigger _Initialization - All
     Pages_. In its configuration settings add the parameter `send_page_view` =
     `false`, so the tag does not count a page view on its own.
   - A **Google Analytics: GA4 Event** tag: Measurement ID as above, event name
     `page_view`, event parameters `page_location` = `{{page_location}}` and
     `page_title` = `{{page_title}}`, trigger the Custom Event from step 4.
6. Leave the consent settings of both tags on the built-in checks
   (`analytics_storage`). Do not add `ad_storage` or any ads tag.
7. **Submit** (publish) the container.

**3. Cloudflare** (Workers project, Settings, Variables and secrets, **Build**
section): add `VITE_GTM_ID` = the container ID (plain text, it is public), and
retry the build.

**4. Check it:** open the site in a normal window, click **Accept**, move around,
and watch GA4's **Realtime** report: a page view per route, and for a filtered
list its own address with no `q`. Then decline from `/privacy` and check that the
cookies are gone (DevTools, Application, Cookies).

## What a client project would reuse

The pieces that carry over: a Tag Manager container with built-in tags only; a
data-layer event plan (here one event, `spa_page_view`; INT-67 adds product
events the same way); Consent Mode v2 with a banner that blocks loading (swap the
banner for a certified consent platform such as Cookiebot or CookieYes when a
client needs ads or wants a managed one); a CSP built from Google's host list;
GA4 retention, Google signals and enhanced-measurement settings; and checking it
all with Realtime and DebugView instead of trusting the tags.
