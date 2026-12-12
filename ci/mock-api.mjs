// A small stand-in for the real API, for the accessibility and speed checks in
// CI. It serves the fixtures in ci/fixtures (a copy of the public catalog, see
// capture-fixtures.mjs) in the same shapes as the real API, with the same
// filtering and paging, so the pages are drawn with real content and the checks
// are repeatable. It is not a test of the API (the backend has its own tests).
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 8788);
const read = (name) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"),
  );

const questions = read("questions");
const tags = read("tags");
const difficulties = read("difficulties");
const notFound = read("not-found");

const ok = (message, data) => ({ success: true, message, data });

// The same rules as the API: topics (any or all of them), difficulty, a text
// search in the title and the answer, then a page of the result
const filterQuestions = (params) => {
  const slugs = (params.get("tags") ?? "").split(",").filter(Boolean);
  const levels = (params.get("difficulty") ?? "").split(",").filter(Boolean);
  const text = (params.get("q") ?? "").trim().toLowerCase();
  const matchAll = params.get("match") === "all";
  return questions.filter((question) => {
    const own = question.tags.map((tag) => tag.slug);
    if (slugs.length > 0) {
      const hits = slugs.filter((slug) => own.includes(slug)).length;
      if (matchAll ? hits !== slugs.length : hits === 0) return false;
    }
    if (levels.length > 0 && !levels.includes(question.difficulty))
      return false;
    if (
      text &&
      !`${question.title} ${question.answer}`.toLowerCase().includes(text)
    )
      return false;
    return true;
  });
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
  const send = (status, body) => {
    response.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET, OPTIONS",
    });
    response.end(JSON.stringify(body));
  };

  if (request.method === "OPTIONS") return send(204, {});
  if (request.method !== "GET") return send(405, { success: false });

  const path = url.pathname;
  if (path === "/api/health")
    return send(200, { status: "ok", database: "ok" });
  if (path === "/api/tags")
    return send(200, ok("Tags retrieved successfully", { list: tags }));
  if (path === "/api/difficulties")
    return send(
      200,
      ok("Difficulties retrieved successfully", { list: difficulties }),
    );

  if (path === "/api/questions") {
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit")) || 10),
    );
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const matching = filterQuestions(url.searchParams);
    const totalPages = Math.max(1, Math.ceil(matching.length / limit));
    return send(
      200,
      ok("Questions retrieved successfully", {
        pagination: { page, limit, total: matching.length, totalPages },
        list: matching.slice((page - 1) * limit, page * limit),
      }),
    );
  }

  const one = /^\/api\/questions\/(\d+)$/.exec(path);
  if (one) {
    const question = questions.find((item) => item.id === Number(one[1]));
    return question
      ? send(200, ok("Question retrieved successfully", question))
      : send(404, notFound);
  }
  return send(404, notFound);
});

server.listen(PORT, "127.0.0.1", () =>
  console.log(`mock API on http://127.0.0.1:${PORT}`),
);
