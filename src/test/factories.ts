import { HttpResponse } from "msw";
import type { Pagination, Question, QuestionListResponse } from "../api/types";

// A question with every field filled in; a test changes what it cares about
export const makeQuestion = (
  id: number,
  overrides: Partial<Question> = {},
): Question => ({
  id,
  title: `Question ${id}`,
  answer: `Answer ${id}`,
  label: null,
  preview: `Answer ${id}`,
  lead: `Answer ${id}`,
  body: "",
  difficulty: "easy",
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

// The API's success envelope around some data
export const ok = <T>(data: T, status = 200) =>
  HttpResponse.json({ success: true, message: "OK", data }, { status });

// The API's error envelope
export const fail = (
  status: number,
  code: string,
  message = "Something went wrong",
  details?: unknown,
) =>
  HttpResponse.json(
    { success: false, message, error: { code, details } },
    { status },
  );

// One page of a list, like GET /questions answers it
export const listPage = (
  questions: Question[],
  pagination: Pagination,
): QuestionListResponse => ({ list: questions, pagination });

// Cuts `all` into the page the request asks for (`?page=2&limit=8`), so a test
// can serve a whole catalog from one handler
export const pageOf = (all: Question[], url: string) => {
  const params = new URL(url).searchParams;
  const page = Number(params.get("page") ?? 1);
  const limit = Number(params.get("limit") ?? 8);
  return listPage(all.slice((page - 1) * limit, page * limit), {
    page,
    limit,
    total: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / limit)),
  });
};
