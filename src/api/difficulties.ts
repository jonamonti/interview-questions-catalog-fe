import request from "./client";
import type { DifficultyListResponse } from "./types";

export const getDifficulties = (): Promise<DifficultyListResponse> => {
  return request<DifficultyListResponse>("/difficulties");
};
