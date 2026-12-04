# Security policy

This is a personal project: a public, read-only catalog of interview questions
(the site in this repository and the API in
[interview-questions-catalog-be](https://github.com/jonamonti/interview-questions-catalog-be)).
There is no login, no user accounts, no cookies and no stored visitor data. Even
so, if you find a security problem, I would like to hear about it.

## How to report

**Use GitHub's private reporting:** open the
[Security tab](https://github.com/jonamonti/interview-questions-catalog-fe/security/advisories/new)
of this repository and choose **Report a vulnerability**. Only I can see the
report, and we can talk there.

Please do not open a public issue or a pull request for a security problem
before it is fixed.

A good report says:

- what the problem is and where (a URL, a page, a file);
- how to reproduce it (the steps, the input);
- what you think an attacker could do with it.

## What to expect

I read every report and answer on a best-effort basis, usually within a week. I
will tell you whether I can reproduce it, and when it is fixed. If you want to be
credited when the fix is published, say so in the report.

There is no bug bounty.

## What is in scope

- The site (`https://questions-i-got-asked.dev`, also reachable at the old
  `https://interview-questions-catalog.jonathanmonti.workers.dev`) and
  its code in this repository: cross-site scripting, a way around the Content
  Security Policy, a missing or wrong security header, something that makes a
  visitor's browser contact another site, and similar.
- The API and its code, in the backend repository (report it there).

## What is out of scope

- Denial-of-service and load tests (the API runs on a free host that sleeps when
  idle, and has rate limits).
- Social engineering, physical attacks, and attacks on the services I use
  (GitHub, Render, Neon, Cloudflare): report those to the provider.
- Findings that need an already compromised browser or computer.

## Supported versions

Only the current `main` branch, which is what runs in production.

## How the site is secured

The site sends security headers (`public/_headers`): HTTPS only (HSTS), no
framing, no content-type sniffing and a Content Security Policy that only lets
the page load its own files and call its own API. Answers are rendered from
Markdown without injecting raw HTML, and links to other sites open in a new tab
with `noopener noreferrer`.
