// What the Worker needs to know about the app's addresses and about the files
// it serves itself (robots.txt, sitemap.xml). Plain functions, so they have
// tests (routes.test.ts). The app's own routes are in src/router.tsx.

export type Route =
  | { kind: "home" }
  | { kind: "all" }
  | { kind: "privacy" }
  | { kind: "question"; id: number }
  // A page the app has but that must not be indexed (the Sentry test page)
  | { kind: "hidden" }
  | { kind: "robots" }
  | { kind: "sitemap" }
  // A file in dist/ (the build, icons, .well-known): handed to the assets as is
  | { kind: "asset" }
  // Not an address of the app: answered with a 404 and the app's own page
  | { kind: "unknown" };

// The API's ids are 32-bit integers
const MAX_ID = 2147483647;

export const parseRoute = (pathname: string): Route => {
  // /all/ is /all
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  if (path === "/") return { kind: "home" };
  if (path === "/all") return { kind: "all" };
  if (path === "/privacy") return { kind: "privacy" };
  if (path === "/sentry-test") return { kind: "hidden" };
  if (path === "/robots.txt") return { kind: "robots" };
  if (path === "/sitemap.xml") return { kind: "sitemap" };

  const question = /^\/questions\/(\d{1,10})$/.exec(path);
  if (question) {
    const id = Number(question[1]);
    // Leading zeros are another address for the same question: not one of ours
    if (String(id) === question[1] && id >= 1 && id <= MAX_ID)
      return { kind: "question", id };
    return { kind: "unknown" };
  }

  // Build output, icons and /.well-known/...: anything with a file extension
  if (path.startsWith("/assets/") || path.startsWith("/.well-known/"))
    return { kind: "asset" };
  if (/\.[a-z0-9]{2,5}$/i.test(path)) return { kind: "asset" };

  return { kind: "unknown" };
};

export const robotsTxt = (siteUrl: string) =>
  [
    "User-agent: *",
    "Allow: /",
    "Disallow: /sentry-test",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export type SitemapQuestion = { id: number; updatedAt?: string };

// The sitemap lists the pages worth finding: the home page, the grid, the
// privacy page and one address per question. `lastmod` is the day the question
// last changed, when the API says so.
export const sitemapXml = (siteUrl: string, questions: SitemapQuestion[]) => {
  const entry = (path: string, lastmod?: string) =>
    `  <url>\n    <loc>${escapeXml(siteUrl + path)}</loc>${
      lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ""
    }\n  </url>`;

  const day = (iso?: string) =>
    iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : undefined;

  const entries = [
    entry("/"),
    entry("/all"),
    entry("/privacy"),
    ...[...questions]
      .sort((a, b) => a.id - b.id)
      .map((question) =>
        entry(`/questions/${question.id}`, day(question.updatedAt)),
      ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
};
