// The Worker in front of the static files (INT-63). The site is a single-page
// app: every address gets the same index.html, so a shared link to one question
// would show the same title and preview as every other page. This Worker
// answers the page addresses itself, takes the question from the API, and
// rewrites the title, description and canonical link in the HTML on its way out.
// It also serves robots.txt and sitemap.xml, and sends the old workers.dev
// address to the domain. Files in /assets/ never come through here.
//
// No script is added to the page: it only changes text and attributes, so the
// Content Security Policy in public/_headers stays as it is.
import { apiHeaders } from "./api-headers.ts";
import {
  ALL_DESCRIPTION,
  descriptionFrom,
  HOME_DESCRIPTION,
  HOME_TITLE,
  PRIVACY_DESCRIPTION,
  titleFor,
} from "../src/seo/meta.ts";
import {
  parseRoute,
  robotsTxt,
  sitemapXml,
  type SitemapQuestion,
} from "./routes.ts";

type Env = {
  ASSETS: Fetcher;
  // The domain the site lives at, and the API it reads from (wrangler.jsonc)
  SITE_URL: string;
  API_URL: string;
  // A Worker secret, set in Cloudflare (worker/api-headers.ts); not in any file
  ORIGIN_SECRET?: string;
};

// The old address (INT-59). Only this exact host is redirected: the preview
// deploys of pull requests have their own hosts and must keep working.
const OLD_HOST = "interview-questions-catalog.jonathanmonti.workers.dev";

// Wait this long for the API before serving the normal page instead
const API_TIMEOUT_MS = 3000;
const SITEMAP_TTL_SECONDS = 3600;
const API_PAGE_SIZE = 100;

type PageMeta = {
  // Left out: the page keeps the title and description of index.html
  title?: string;
  description?: string;
  // The path of the canonical address, without a query
  path: string;
  type?: "website" | "article";
};

const ALL_META: PageMeta = {
  title: titleFor("All questions"),
  description: ALL_DESCRIPTION,
  path: "/all",
};

const PRIVACY_META: PageMeta = {
  title: titleFor("Privacy"),
  description: PRIVACY_DESCRIPTION,
  path: "/privacy",
};

type ApiQuestion = {
  id: number;
  title: string;
  lead?: string;
  preview?: string;
  updatedAt?: string;
};

// What the API call came to, for the `x-seo-api` header of a page served
// without its question ("403", "timeout", ...): the one way to see from outside
// why the generic text was served. A status number and a word, nothing else.
type Failure = { failed: string };

const describeFailure = (response: Response) => {
  const mitigated = response.headers.get("cf-mitigated");
  return `${response.status}${mitigated ? ` ${mitigated}` : ""}`;
};

// A real 404 from the API means "missing" (a 404 page). Anything else that is
// not a good answer (it is down, it is slow, it refuses the call) is a failure:
// the visitor still gets the normal page.
const fetchApi = async (
  env: Env,
  path: string,
  ttl: number,
): Promise<Response | Failure> => {
  try {
    return await fetch(`${env.API_URL}/api${path}`, {
      headers: apiHeaders(env.ORIGIN_SECRET),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      // Errors are not kept
      cf: { cacheTtlByStatus: { "200-299": ttl, "404": 60, "500-599": 0 } },
    });
  } catch (error) {
    return {
      failed:
        error instanceof Error && error.name === "TimeoutError"
          ? "timeout"
          : "network",
    };
  }
};

const fetchQuestion = async (
  env: Env,
  id: number,
): Promise<ApiQuestion | "missing" | Failure> => {
  const response = await fetchApi(env, `/questions/${id}`, 300);
  if ("failed" in response) return response;
  if (response.status === 404) return "missing";
  if (!response.ok) return { failed: describeFailure(response) };
  try {
    const body = (await response.json()) as { data?: ApiQuestion };
    return body.data?.title ? body.data : { failed: "no-title" };
  } catch {
    return { failed: "bad-json" };
  }
};

// Every question, 100 at a time (the most the API gives)
const listQuestions = async (
  env: Env,
): Promise<SitemapQuestion[] | Failure> => {
  const questions: SitemapQuestion[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const response = await fetchApi(
      env,
      `/questions?limit=${API_PAGE_SIZE}&page=${page}`,
      300,
    );
    if ("failed" in response) return response;
    if (!response.ok) return { failed: describeFailure(response) };
    try {
      const body = (await response.json()) as {
        data?: {
          list?: SitemapQuestion[];
          pagination?: { totalPages?: number };
        };
      };
      const list = body.data?.list;
      if (!list) return { failed: "no-list" };
      questions.push(...list.map(({ id, updatedAt }) => ({ id, updatedAt })));
      if (page >= (body.data?.pagination?.totalPages ?? 1)) return questions;
    } catch {
      return { failed: "bad-json" };
    }
  }
  return questions;
};

const textResponse = (body: string, type: string, maxAge: number) =>
  new Response(body, {
    headers: {
      "content-type": type,
      "cache-control": `public, max-age=${maxAge}`,
      "x-content-type-options": "nosniff",
    },
  });

const serveSitemap = async (
  env: Env,
  request: Request,
  context: ExecutionContext,
) => {
  // Built from the API, so it is kept for an hour instead of on every request
  const cache = caches.default;
  const key = new Request(`${env.SITE_URL}/sitemap.xml`);
  const kept = await cache.match(key);
  if (kept) return kept;

  const questions = await listQuestions(env);
  if ("failed" in questions) {
    console.error("sitemap: the API call failed", questions.failed);
    return new Response("The question list is not available. Try again soon.", {
      status: 503,
      headers: {
        "retry-after": "300",
        "content-type": "text/plain",
        "x-seo-api": questions.failed,
      },
    });
  }

  const response = textResponse(
    sitemapXml(env.SITE_URL, questions),
    "application/xml; charset=utf-8",
    SITEMAP_TTL_SECONDS,
  );
  if (request.method === "GET")
    context.waitUntil(cache.put(key, response.clone()));
  return response;
};

// The app's page (dist/index.html), whatever the address was
const fetchShell = (request: Request, env: Env) => {
  const headers = new Headers(request.headers);
  // The body is changed below, so a 304 for the original would be wrong
  for (const name of ["if-none-match", "if-modified-since", "range"])
    headers.delete(name);
  return env.ASSETS.fetch(
    new Request(new URL("/", request.url), { method: request.method, headers }),
  );
};

const rewrite = (shell: Response, siteUrl: string, meta: PageMeta) => {
  const canonical = `${siteUrl}${meta.path}`;
  const setContent = (value?: string) => ({
    element: (element: Element) => {
      if (value !== undefined) element.setAttribute("content", value);
    },
  });

  return new HTMLRewriter()
    .on("title", {
      element: (element) => {
        if (meta.title !== undefined) element.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(meta.title))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[property="og:url"]', setContent(canonical))
    .on('meta[property="og:type"]', setContent(meta.type))
    .on('meta[name="twitter:title"]', setContent(meta.title))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('link[rel="canonical"]', {
      element: (element) => {
        element.setAttribute("href", canonical);
      },
    })
    .transform(shell);
};

const page = (
  shell: Response,
  siteUrl: string,
  meta: PageMeta | undefined,
  status: number,
  noindex: boolean,
  // Why the generic text was served (see Failure); empty when all went well
  apiNote = "",
) => {
  const body = meta ? rewrite(shell, siteUrl, meta) : shell;
  const headers = new Headers(shell.headers);
  // The tag and the length belong to the original body
  headers.delete("etag");
  headers.delete("content-length");
  if (noindex) headers.set("x-robots-tag", "noindex");
  if (apiNote) headers.set("x-seo-api", apiNote);
  return new Response(body.body, { status, headers });
};

// If anything in the Worker throws, the visitor still gets the page: the plain
// static file, as if the Worker were not there. A bug here must never take the
// site down.
const handle = async (
  request: Request,
  env: Env,
  context: ExecutionContext,
): Promise<Response> => {
  const url = new URL(request.url);

  // The old address: one permanent move to the domain, same path
  if (url.hostname === OLD_HOST)
    return Response.redirect(
      `${env.SITE_URL}${url.pathname}${url.search}`,
      301,
    );

  if (request.method !== "GET" && request.method !== "HEAD")
    return env.ASSETS.fetch(request);

  const route = parseRoute(url.pathname);
  // Preview deploys have other hosts: they must not be found on Google
  const isOtherHost = url.host !== new URL(env.SITE_URL).host;

  switch (route.kind) {
    case "asset": {
      const file = await env.ASSETS.fetch(request);
      // A file that does not exist gets the app's page from the single-page
      // fallback with a 200: a real 404 tells crawlers (and scanners) it is not there
      if (file.headers.get("content-type")?.startsWith("text/html"))
        return page(file, env.SITE_URL, undefined, 404, true);
      return file;
    }
    case "robots":
      return textResponse(
        robotsTxt(env.SITE_URL),
        "text/plain; charset=utf-8",
        3600,
      );
    case "sitemap":
      return serveSitemap(env, request, context);
    case "home":
      return page(
        await fetchShell(request, env),
        env.SITE_URL,
        {
          title: HOME_TITLE,
          description: HOME_DESCRIPTION,
          path: "/",
        },
        200,
        isOtherHost,
      );
    case "all":
      return page(
        await fetchShell(request, env),
        env.SITE_URL,
        ALL_META,
        200,
        isOtherHost,
      );
    case "privacy":
      return page(
        await fetchShell(request, env),
        env.SITE_URL,
        PRIVACY_META,
        200,
        isOtherHost,
      );
    case "hidden":
      return page(
        await fetchShell(request, env),
        env.SITE_URL,
        undefined,
        200,
        true,
      );
    case "unknown":
      // The app shows its own "not found" page; crawlers get the 404
      return page(
        await fetchShell(request, env),
        env.SITE_URL,
        { title: titleFor("Page not found"), path: url.pathname },
        404,
        true,
      );
    case "question": {
      const [shell, question] = await Promise.all([
        fetchShell(request, env),
        fetchQuestion(env, route.id),
      ]);
      if (question === "missing")
        return page(
          shell,
          env.SITE_URL,
          { title: titleFor("Question not found"), path: url.pathname },
          404,
          true,
        );
      // The API is down or slow: the normal page and the generic text, but its
      // own canonical address, so Google does not fold it into the home page
      if (typeof question === "object" && "failed" in question) {
        console.error("question page: the API call failed", question.failed);
        return page(
          shell,
          env.SITE_URL,
          { path: `/questions/${route.id}` },
          200,
          isOtherHost,
          question.failed,
        );
      }
      return page(
        shell,
        env.SITE_URL,
        {
          title: titleFor(question.title),
          description: descriptionFrom(question.lead || question.preview || ""),
          path: `/questions/${route.id}`,
          type: "article",
        },
        200,
        isOtherHost,
      );
    }
  }
};

export default {
  async fetch(request, env, context): Promise<Response> {
    try {
      return await handle(request, env, context);
    } catch (error) {
      console.error("worker failed, serving the static file", error);
      return env.ASSETS.fetch(request);
    }
  },
} satisfies ExportedHandler<Env>;
