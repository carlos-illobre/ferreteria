// An action's body is validated once, at the entry, against its schema (ADR-0028 §3, ADR-0046 §3).
import { Hono } from "hono";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { createAnswerError } from "./answerError";
import { validBody } from "./validBody";

const app = new Hono()
  .post("/action", async (c) =>
    c.json(await validBody(c, v.object({ count: v.pipe(v.string(), v.transform(Number)) }))),
  )
  .onError(createAnswerError());

describe("validBody", () => {
  it("ADR-0028 §3: a body that matches reaches the action as the schema's output", async () => {
    const response = await app.request("/action", { method: "POST", body: '{"count":"2"}' });
    expect(await response.json()).toEqual({ count: 2 });
  });

  it.each([
    ["does not match", '{"count":2}'],
    ["is not JSON", "count=2"],
    ["is empty", ""],
  ])("ADR-0046 §3: a body that %s answers 400 invalid_body", async (_, body) => {
    const response = await app.request("/action", { method: "POST", body });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "invalid_body",
      message: "The request does not have the expected data.",
    });
  });
});
