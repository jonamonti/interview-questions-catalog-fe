# Tagged links (INT-68)

Where visits come from is only half known without tags: LinkedIn's app,
WhatsApp, PDFs and email clients often send no referrer, so those visits show up
as "direct". A **UTM tag** on the link you share says where it was shared, and
GA4 reads it.

## The convention

Always **lowercase**, words separated by hyphens, no spaces, and **never any
personal data** in a value (no names, no email addresses: they go to Google).

| Tag            | What it says                                 | Values                                            |
| -------------- | -------------------------------------------- | ------------------------------------------------- |
| `utm_source`   | the place the link lives                     | `linkedin`, `github`, `cv`, `email`, `whatsapp`   |
| `utm_medium`   | the kind of link, **one of GA4's own words** | `social`, `email`, `referral`                     |
| `utm_campaign` | why it is shared (optional)                  | `job-search-2026`                                 |
| `utm_content`  | the exact placement                          | `profile-featured`, `post`, `readme-fe`, `cv-pdf` |

**Why the medium is not free text.** GA4 sorts visits into channels (Social,
Email, Referral, ...) by `utm_medium` and the source, and its default channel
groups cannot be edited ([Google's definitions](https://support.google.com/analytics/answer/9756891)).
A made-up medium such as `profile` or `pdf` would put the visit in
"Unassigned". The placement detail goes in `utm_content` instead. After the first
real visit, check in GA4 (Reports, Acquisition, Traffic acquisition) that the
channel is the one you expect.

## Ready links

Add the same ending to a link to any page, for example a question:
`https://questions-i-got-asked.dev/questions/32?utm_source=...`.

| Where                          | Link                                                                                                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LinkedIn profile, Featured     | `https://questions-i-got-asked.dev/?utm_source=linkedin&utm_medium=social&utm_campaign=job-search-2026&utm_content=profile-featured`                                         |
| LinkedIn profile, website box  | `https://questions-i-got-asked.dev/?utm_source=linkedin&utm_medium=social&utm_campaign=job-search-2026&utm_content=profile-website`                                          |
| A LinkedIn post                | `https://questions-i-got-asked.dev/?utm_source=linkedin&utm_medium=social&utm_campaign=job-search-2026&utm_content=post` (add the month to tell posts apart: `post-2026-12`) |
| CV (PDF)                       | `https://questions-i-got-asked.dev/?utm_source=cv&utm_medium=referral&utm_campaign=job-search-2026&utm_content=cv-pdf`                                                       |
| GitHub profile README          | `https://questions-i-got-asked.dev/?utm_source=github&utm_medium=referral&utm_campaign=job-search-2026&utm_content=profile-readme`                                           |
| A repository README (frontend) | `https://questions-i-got-asked.dev/?utm_source=github&utm_medium=referral&utm_campaign=job-search-2026&utm_content=readme-fe`                                                |
| A repository README (backend)  | `https://questions-i-got-asked.dev/?utm_source=github&utm_medium=referral&utm_campaign=job-search-2026&utm_content=readme-be`                                                |
| A message to a recruiter       | `https://questions-i-got-asked.dev/?utm_source=email&utm_medium=email&utm_campaign=job-search-2026&utm_content=recruiter-message`                                            |
| A chat message (WhatsApp, DM)  | `https://questions-i-got-asked.dev/?utm_source=whatsapp&utm_medium=social&utm_campaign=job-search-2026&utm_content=message`                                                  |

Use one link per place, and do not reuse the one from another place: two places
with the same link cannot be told apart afterwards.

## What the site does with the tags

(`src/analytics/campaign.ts`)

- **They leave the address on arrival.** The page opens, the `utm_*` tags are
  taken off the address bar before the router starts (every one of them, even an
  unknown `utm_x`), and the rest of the address, such as `?tags=javascript`, stays
  and still filters. So a link copied from the address bar does not carry your
  tags, and does not credit someone else's visit to your campaign.
- **They are not lost.** The five standard tags are kept in memory (lowercased, cut
  to 100 characters) and put on the **first page view that is really sent**: the
  visitor may accept counting some seconds after arriving, when the address no
  longer has them. Later page views do not carry them. Nothing is sent to Google
  until the visitor accepts, as for every other measurement.
- **They come back for a moment when counting starts.** Google's own first page
  view, which starts the session and so decides where the visit came from, reads
  the address the page has at that moment. Found 2026-12-14 with a clean test:
  the session started without the tags and showed `(not set)`, because our
  tagged page view arrived second. So when the visitor accepts, the tags are put
  back in the address for 3 seconds while Google loads, then taken off again
  (`restoreCampaignInAddress`, `removeCampaignFromAddress`). The router does not
  notice.
- **The canonical link has no tags.** It is the fixed address `<site>/` in
  `index.html`.
- An address with no `utm_` tag is not touched at all.

## Check it

1. Open one of the links above in a browser without blockers (Safari on a phone),
   and accept counting.
2. In GA4, **Realtime** shows the first user source for the visit
   (`linkedin`, for example). In the reports (a day later), **Traffic
   acquisition** has _Session source / medium_ (`linkedin / social`) and
   _Session campaign_; the placement is in the dimension _Session manual ad
   content_.
3. The address in the browser has no `utm_` tags after the page loads.
