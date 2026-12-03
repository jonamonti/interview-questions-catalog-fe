import type { QuestionFilters } from "./types";

export const queryKeys = {
  tags: ["tags"],
  difficulties: ["difficulties"],
  questions: {
    detail: (id: number | undefined) => ["questions", "detail", id] as const,
    // The page size is part of the key: the list loads 8 at a time and the
    // grid 16, and they must not share one cache entry.
    list: (filters: QuestionFilters, pageSize: number) =>
      ["questions", "list", filters, pageSize] as const,
  },
} as const;
