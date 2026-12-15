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
  `page_path`, `page_location` and `page_title` (the container uses the last two).
  The location **has the `q` parameter removed** (it is what the visitor
  searched for); topic, difficulty and match filters stay, so a filtered list is
  its own page view. Typing in the search box changes the URL but not the
  cleaned address, so it does not count again.
- **The landing page is counted by Google, not by us** (INT-78, found
  2026-12-14). When Google's script loads, its Google tag sends a `page_view` for
  the page that is open, with the session start. That one cannot be turned off
  from Tag Manager: `send_page_view = false` in the tag, a boolean instead of
  text, removing the row and a `gtag('config', ..., {send_page_view: false})`
  pushed first were all tried, and the stream has no automatic page view
  (`__ccd_em_page_view`) either. Until then every visit counted its landing page
  twice, so **page view numbers before this fix (2026-12-14) are about double** (sessions,
  users and other events are right). The code therefore skips its own page view
  for the first address after the script loads (`landingCountedByGoogle` in
  `analytics.ts`). It also puts the campaign tags back in the address for 3
  seconds so that Google's page view carries them (`docs/utm-links.md`). If
  Google ever stops sending that page view, the landing page would not be
  counted: check with step 4 below (the `page_view` row of Realtime should show each address once).
- **Decline or take it back** (the `/privacy` page): consent is updated to
  denied and the `_ga` and `_ga_*` cookies are removed.
- **Off in development** and in any build without `VITE_GTM_ID`: nothing is sent
  and the banner does not appear.

## Product events (INT-67)

Besides page views, the code sends **one kind of data layer event**,
`product_event`, from `trackEvent()` in `src/analytics/analytics.ts`. It carries
the event's name in `ga_event` and its parameters as flat keys. Nothing is sent
until the visitor has accepted, so never in development.

| `ga_event`      | When                                                     | Parameters                                                                                                                   |
| --------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `question_open` | a question opens                                         | `question_id`, `opened_from`: `list`, `grid`, `previous_next`, `shared_link` (first load at a question address) or `history` |
| `search`        | the text in the search box has stayed the same for 1.2 s | `search_term`, `results_count`                                                                                               |
| `filter_used`   | a topic, a difficulty, the match mode, or Clear          | `change` (`tag`, `difficulty`, `match`, `clear`), `tags`, `difficulties`, `match` (the state after the change)               |
| `view_switch`   | list to grid or back                                     | `view` (where it went)                                                                                                       |
| `theme_switch`  | dark or light                                            | `theme` (what it became)                                                                                                     |
| `load_more`     | Load more                                                | `view`, `loaded` (how many were showing)                                                                                     |

**Search is the one that carries visitor-typed text**, so it is handled with care:
only the settled text, never each keystroke; trimmed, spaces collapsed, cut to
60 characters; a text that looks like an email address or a phone number is sent
as `[removed]`; and the privacy page says so. A `results_count` of 0 is a question
worth adding. The `q` parameter is still removed from page views.

**Why one event and not six.** Tag Manager has a single trigger and a single GA4
event tag for all of them, which read the name and the parameters from the data
layer. The data layer remembers the last value of every key, so each push sets
**every** parameter, the unused ones to `undefined`; without that, an old search
text would be attached to a later `theme_switch`. Adding an event means a new
name in `EventName`, a call to `trackEvent`, and a row in the privacy page:
nothing changes in the container (a new _parameter_ also needs its variable and
row in the tag, below).

**Container setup for the events** (Tag Manager)

1. **Variables:** _Data Layer Variables_, one for each name below (the Data Layer
   Variable Name is the same word, Version 2): `ga_event`, `question_id`,
   `opened_from`, `search_term`, `results_count`, `change`, `tags`, `difficulties`,
   `match`, `view`, `theme`, `loaded`. Name them `DLV <word>`.
2. **Trigger:** _Custom Event_, Event name `product_event`, named
   `Event product_event`.
3. **Tag:** _Google Analytics: GA4 Event_, Measurement ID `G-XXXXXXXXXX`, **Event
   Name `{{DLV ga_event}}`**, and one event parameter row for each of the eleven
   keys other than `ga_event` (name `question_id`, value `{{DLV question_id}}`,
   and so on). A key that is `undefined` is not sent. Trigger: `Event product_event`.
   Name it `GA4 product_event`. Consent: _Require additional consent_
   `analytics_storage`, as for the other tags.
4. **Submit** (publish).

**Do not name a parameter `source`, `medium`, `campaign`, `term` or `content`.**
GA4 reads those names as the visit's traffic source. The first version called
the place a question was opened from `source`, and Traffic acquisition showed
sessions with the source `previous_next` and no medium (Unassigned), instead of
the real source. It is `opened_from` now (INT-67, found 2026-12-11).

**GA4:** Realtime shows the event names and their parameters as soon as they
arrive. To use the parameters in reports and Explorations, register them first
(Admin, Custom definitions, **Create custom dimension**, scope _Event_, one per
parameter): `question_id`, `opened_from`, `search_term`, `results_count`, `change`,
`tags`, `difficulties`, `match`, `view`, `theme`, `loaded`. The free limit is 50
event-scoped dimensions. A dimension only fills in from the day it is created.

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
   The Measurement ID (`G-XXXXXXXXXX`) is at the top right of the stream's page
   (Admin, Data streams). The "Set up a Google tag" screen that follows only
   offers a snippet and a **container ID of its own** (`GTM-…`) that Google
   creates for the stream: ignore both, and do not paste the snippet into the site.
2. In the stream's **Enhanced measurement**:
   - Open the **Advanced settings** under **Page views** and **untick "Page
     changes based on browser history events"**. **This is a separate checkbox**:
     it stays ticked when the _Page views_ toggle is off, and while it is ticked
     Google counts every route change itself, so each page view arrives twice
     (found on 2026-12-09).
   - Turn **off Site search**. It reads the search parameter in the address (`q`) and
     sends what the visitor typed.
   - Form interactions, Video engagement and File downloads do not apply to this
     site: off. Scrolls and Outbound clicks (which reference links get opened) are
     kept.
3. Admin, Data collection and modification, **Data retention**: set **Event data
   retention to 14 months** (the default is 2, and the privacy page says 14) and
   save. User data retention is 14 months already. Changes take effect after 24
   hours.
4. Admin, Data collection: leave **Google signals** and **User-provided data** off,
   and do not link Google Ads.
5. **Redact the search text from every address.** Google adds the page's real
   address (`page_location`) to **every** event it sends, including its own scroll
   and engagement events and our product events, and while someone is searching
   that address ends in `?q=<what they typed>`. Our own `page_view` tag sends a
   cleaned address, but that does not cover the others (found on 2026-12-09, in
   Realtime). Fix: in the stream, **Redact data**: under _URL query parameter keys_
   add `q` (type it and press **Enter** so it becomes a chip, then save), and turn
   on _Email addresses_. Google then replaces the value: `?q=(redacted)`. It does
   this in the visitor's browser before sending, from the stream's published
   settings, which browsers keep for up to **15 minutes**: a test right after
   saving can still show the old address. The searched text itself still arrives,
   deliberately, in the `search_term` parameter of the `search` event, where the
   code has cut it to 60 characters and removed emails and phone numbers.
6. Optional: a data filter for internal traffic, so your own visits are not
   counted.

**2. Tag Manager** (tagmanager.google.com)

1. Create an account and a **Web** container. Copy the container ID (`GTM-XXXXXXX`).
   It is not the one Google created for the stream in step 1.
2. Admin, Container settings: tick **Enable consent overview**.
3. **Variables:** two _Data Layer Variables_, `DLV page_location` and
   `DLV page_title` (the Data Layer Variable Name is `page_location` and
   `page_title`).
4. **Triggers:** one _Custom Event_ with Event name `spa_page_view`.
5. **Tags:**
   - A **Google tag** with your Measurement ID, trigger _Initialization - All
     Pages_. In its configuration settings add the parameter `send_page_view` =
     `false`, so the tag does not count a page view on its own.
   - A **Google Analytics: GA4 Event** tag: Measurement ID as above, event name
     `page_view`, event parameters `page_location` = `{{DLV page_location}}` and
     `page_title` = `{{DLV page_title}}`, trigger the Custom Event from step 4.
6. In both tags, Advanced Settings, Consent Settings: **Require additional
   consent for tag to fire** with `analytics_storage` only (an extra guard, and the
   tags then show as "Consent configured" in the consent overview). The built-in
   checks cannot be removed and stay as they are. Do not add `ad_storage`,
   `ad_user_data`, `ad_personalization` or any ads tag.
7. **Submit** (publish) the container.

**3. Cloudflare** (Workers project, Settings, Variables and secrets, **Build**
section): add `VITE_GTM_ID` = the container ID (plain text, it is public), and
retry the build.

**4. Check it**

- Use a browser **without ad or privacy blockers** (a phone with Safari, for
  example). A blocker such as Brave Shields, or an extension, stops Google's script
  without any CSP violation: the requests only fail. When that happens in a
  desktop browser, test from another one.
- Open the site, click **Accept**, move around, and watch GA4's **Realtime** report
  (pick the right property first: the property selector lists every account). Each
  route is one page view, and a filtered list is its own address with no `q`. Click
  the `page_view` row and then `page_location` to see the addresses and their
  counts; they should be **once each**. Realtime only keeps the last 30 minutes, so
  traffic from an earlier test can mix into the counts.
- Settings can be read without opening a dashboard. The published container is at
  `https://www.googletagmanager.com/gtm.js?id=GTM-XXXXXXX` (look for the tags,
  the measurement ID and the absence of `__html` and `__jsm`, which are Custom HTML
  and Custom JavaScript). The stream's settings are at
  `https://www.googletagmanager.com/gtag/destination?id=G-XXXXXXXXXX&l=dataLayer&cx=c`:
  there must be **no `__ccd_em_page_view`** entry (that is Google's automatic page
  view) and none for site search, and the `__ccd_auto_redact` entry must show
  `"vtp_redactQueryParams":"q"` and `"vtp_redactEmail":true`.
- Then decline from `/privacy` and check that the cookies are gone (DevTools,
  Application, Cookies).

## What a client project would reuse

The pieces that carry over: a Tag Manager container with built-in tags only; a
data-layer event plan (here one event, `spa_page_view`; INT-67 adds product
events the same way); Consent Mode v2 with a banner that blocks loading (swap the
banner for a certified consent platform such as Cookiebot or CookieYes when a
client needs ads or wants a managed one); a CSP built from Google's host list;
GA4 retention, Google signals and enhanced-measurement settings; and checking it
all with Realtime and DebugView instead of trusting the tags.
