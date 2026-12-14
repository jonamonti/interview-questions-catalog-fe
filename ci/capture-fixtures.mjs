// Refreshes the fixtures in ci/fixtures from the real API. The mock API in CI
// (ci/mock-api.mjs) serves them, so the accessibility and speed checks never
// depend on the live API, the network or a cold start. The data is the public
// catalog. Run it by hand when the catalog has changed enough to matter:
//   node ci/capture-fixtures.mjs [https://api.questions-i-got-asked.dev]
import { mkdirSync, writeFileSync } from "node:fs";

const api = (
  process.argv[2] ?? "https://api.questions-i-got-asked.dev"
).replace(/\/+$/, "");
const headers = {
  "user-agent": "Mozilla/5.0 Chrome/130",
  accept: "application/json",
};

const get = async (path) => {
  const response = await fetch(`${api}/api${path}`, { headers });
  return { status: response.status, body: await response.json() };
};

const questions = [];
for (let page = 1; ; page += 1) {
  const { status, body } = await get(`/questions?limit=100&page=${page}`);
  if (status !== 200) throw new Error(`/questions page ${page}: ${status}`);
  questions.push(...body.data.list);
  if (page >= body.data.pagination.totalPages) break;
}

const tags = await get("/tags");
const difficulties = await get("/difficulties");
const missing = await get("/questions/2147483000");
if (
  tags.status !== 200 ||
  difficulties.status !== 200 ||
  missing.status !== 404
)
  throw new Error("unexpected answers from the API");

mkdirSync("ci/fixtures", { recursive: true });
const write = (name, value) =>
  writeFileSync(`ci/fixtures/${name}.json`, `${JSON.stringify(value)}\n`);
write("questions", questions);
write("tags", tags.body.data.list);
write("difficulties", difficulties.body.data.list);
write("not-found", missing.body);
console.log(
  `${questions.length} questions, ${tags.body.data.list.length} tags saved in ci/fixtures`,
);
