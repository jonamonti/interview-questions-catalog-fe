import { http } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server";
import { listPage, makeQuestion, ok } from "../test/factories";
import { getQuestion, getQuestions } from "./questions";

const captureSearch = () => {
  const seen: string[] = [];
  server.use(
    http.get(`${API}/api/questions`, ({ request }) => {
      seen.push(new URL(request.url).search);
      return ok(listPage([], { page: 1, limit: 8, total: 0, totalPages: 1 }));
    }),
  );
  return seen;
};

describe("getQuestions", () => {
  it("joins tags and difficulties with commas", async () => {
    // ARRANGE
    const seen = captureSearch();

    // ACT
    await getQuestions({
      page: 2,
      limit: 8,
      tags: ["react", "sql"],
      match: "all",
      difficulty: ["easy", "hard"],
      q: "join",
    });

    // ASSERT
    const params = new URLSearchParams(seen[0]);
    expect(Object.fromEntries(params)).toEqual({
      page: "2",
      limit: "8",
      tags: "react,sql",
      match: "all",
      difficulty: "easy,hard",
      q: "join",
    });
  });

  it("leaves out empty tags, empty difficulties and an empty search", async () => {
    // ARRANGE
    const seen = captureSearch();

    // ACT
    await getQuestions({ tags: [], difficulty: [], q: "", page: 1 });

    // ASSERT
    expect(seen[0]).toBe("?page=1");
  });
});

describe("getQuestion", () => {
  it("asks for the question by id", async () => {
    // ARRANGE
    server.use(http.get(`${API}/api/questions/7`, () => ok(makeQuestion(7))));

    // ACT & ASSERT
    expect(await getQuestion(7)).toMatchObject({ id: 7, title: "Question 7" });
  });
});
