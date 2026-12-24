// An action's body is validated once, at the entry, against its schema (ADR-0028 §3, ADR-0046 §3).
import { Hono } from "hono";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { typedText } from "../shared/typedText";
import { createAnswerError } from "./answerError";
import { validBody } from "./validBody";

const email = v.union([v.pipe(v.string(), v.length(0, typedText)), v.pipe(v.string(), v.email())]);
const app = new Hono()
  .post("/action", async (c) =>
    c.json(await validBody(c, v.object({ count: v.pipe(v.string(), v.transform(Number)) }))),
  )
  .post("/bounded", async (c) =>
    c.json(
      await validBody(
        c,
        v.object({
          name: v.pipe(v.string(), v.maxLength(5)),
          email: v.optional(email),
          file: v.optional(v.pipe(v.string(), v.regex(/^\w+$/))),
        }),
      ),
    ),
  )
  .onError(createAnswerError());

const post = (body: string, type = "application/json"): RequestInit => ({
  method: "POST",
  body,
  headers: { "Content-Type": type },
});

describe("validBody", () => {
  it("ADR-0028 §3: a body that matches reaches the action as the schema's output", async () => {
    const response = await app.request("/action", post('{"count":"2"}'));
    expect(await response.json()).toEqual({ count: 2 });
  });

  it.each([
    ["does not match", '{"count":2}'],
    ["is not JSON", "count=2"],
    ["is empty", ""],
  ])("ADR-0046 §3: a body that %s answers 400 invalid_body", async (_, body) => {
    const response = await app.request("/action", post(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "invalid_body",
      message: "The request does not have the expected data.",
    });
  });

  it.each([
    ["a text too long", { name: "Ferretería" }, "invalid_value"],
    ["a text no choice takes", { name: "Ana", email: "ana@" }, "invalid_value"],
    ["a text too long and another field missing its type", { name: "Ferretería", email: 7 }, "invalid_body"],
    ["a file's name the server did not give", { name: "Ana", file: "../x" }, "invalid_body"],
    ["a field of another type", { name: 7 }, "invalid_body"],
    ["a field missing", {}, "invalid_body"],
  ])(
    "S5 SRV-1: what a person may type wrong is told apart from what no screen sends: %s",
    async (_, body, code) => {
      const response = await app.request("/bounded", post(JSON.stringify(body)));
      expect([response.status, await response.json()]).toMatchObject([400, { code }]);
    },
  );

  it("S4 SRV-1: a body under another type, which the size check does not read first, is refused", async () => {
    expect((await app.request("/action", post('{"count":"2"}', "image/webp"))).status).toBe(400);
  });
});
