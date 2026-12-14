import { http } from "msw";
import type {
  Difficulty,
  Question,
  TagWithCount,
  DifficultyWithCount,
} from "../api/types";
import { fail, ok, pageOf } from "./factories";
import { API, server } from "./server";

// What the API does with the filters of GET /questions, enough for the screens
// to behave as they do with the real one
const filterQuestions = (all: Question[], url: URL) => {
  const tags = url.searchParams.get("tags")?.split(",").filter(Boolean) ?? [];
  const difficulty =
    url.searchParams.get("difficulty")?.split(",").filter(Boolean) ?? [];
  const match = url.searchParams.get("match") ?? "any";
  const q = url.searchParams.get("q")?.toLowerCase() ?? "";
  return all.filter((question) => {
    const slugs = question.tags.map((tag) => tag.slug);
    const tagOk =
      tags.length === 0 ||
      (match === "all"
        ? tags.every((tag) => slugs.includes(tag))
        : tags.some((tag) => slugs.includes(tag)));
    const difficultyOk =
      difficulty.length === 0 || difficulty.includes(question.difficulty);
    const qOk = q === "" || question.title.toLowerCase().includes(q);
    return tagOk && difficultyOk && qOk;
  });
};

const countTags = (questions: Question[]): TagWithCount[] => {
  const byId = new Map<number, TagWithCount>();
  for (const question of questions) {
    for (const tag of question.tags) {
      const known = byId.get(tag.id);
      if (known) known.questionCount += 1;
      else byId.set(tag.id, { ...tag, questionCount: 1 });
    }
  }
  return [...byId.values()];
};

const countDifficulties = (questions: Question[]): DifficultyWithCount[] =>
  (["easy", "medium", "hard"] as Difficulty[])
    .map((difficulty) => ({
      difficulty,
      questionCount: questions.filter((q) => q.difficulty === difficulty)
        .length,
    }))
    .filter((item) => item.questionCount > 0);

// Answers the whole read API from a list of questions: the list (with its
// filters and pages), one question, the topics and the difficulties. Returns
// the requests made to the list, so a test can check what was asked.
export const serveCatalog = (questions: Question[]) => {
  const listRequests: URL[] = [];
  server.use(
    http.get(`${API}/api/questions`, ({ request }) => {
      const url = new URL(request.url);
      listRequests.push(url);
      return ok(pageOf(filterQuestions(questions, url), request.url));
    }),
    http.get(`${API}/api/questions/:id`, ({ params }) => {
      const found = questions.find((q) => q.id === Number(params.id));
      return found ? ok(found) : fail(404, "NOT_FOUND", "Question not found");
    }),
    http.get(`${API}/api/tags`, () => ok({ list: countTags(questions) })),
    http.get(`${API}/api/difficulties`, () =>
      ok({ list: countDifficulties(questions) }),
    ),
  );
  return { listRequests };
};

// True when a request to the list carries all of these parameters. The home
// page also asks for the unfiltered list (for the counts), so "the last
// request" is not always the one a test is about.
export const wasAskedFor = (requests: URL[], params: Record<string, string>) =>
  requests.some((url) =>
    Object.entries(params).every(
      ([key, value]) => url.searchParams.get(key) === value,
    ),
  );
