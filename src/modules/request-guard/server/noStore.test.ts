// RNF-29: no answer of the API stays in the browser's cache, a refusal neither.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { ApiError } from "./apiError";
import { createAnswerError } from "./answerError";
import { noStore } from "./noStore";

const app = new Hono()
  .use(noStore)
  .get("/screen", (c) => c.json({ debt: 100 }))
  .get("/refused", () => {
    throw new ApiError(401, "session_missing", "Sign in.");
  })
  .onError(createAnswerError());

describe("noStore", () => {
  it.each([
    ["a screen", "/screen", 200],
    ["a refusal", "/refused", 401],
  ])("RNF-29: %s is never kept in the browser's cache", async (_, path, status) => {
    const response = await app.request(path);
    expect(response.status).toBe(status);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
