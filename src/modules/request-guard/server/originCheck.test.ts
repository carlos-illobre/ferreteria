// CSRF (ADR-0043 §4) on a bare Hono app served at http://shop.example.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { createAnswerError } from "./answerError";
import { originCheck } from "./originCheck";

const app = new Hono()
  .use(originCheck)
  .on(["GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE"], "/thing", (c) => c.json("done"))
  .onError(createAnswerError());

const ask = (method: string, headers: Record<string, string>): Promise<Response> =>
  Promise.resolve(app.request("http://shop.example/thing", { method, headers }));

describe("originCheck", () => {
  it.each(["POST", "PUT", "DELETE"])("ADR-0043 §4: a %s from this same site passes", async (method) => {
    expect((await ask(method, { Origin: "http://shop.example" })).status).toBe(200);
  });

  it.each([
    ["another site", { Origin: "http://other.example" }],
    ["an empty Origin", { Origin: "" }],
    ["Origin null", { Origin: "null" }],
    ["no Origin", {}],
  ])("ADR-0043 §4: a write from %s answers 403 foreign_origin", async (_, headers) => {
    const response = await ask("POST", headers);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      code: "foreign_origin",
      message: "The request does not come from this site.",
    });
  });

  it.each(["GET", "HEAD", "OPTIONS"])(
    "ADR-0028 §2: a %s from another site only reads and passes",
    async (method) => {
      expect((await ask(method, { Origin: "http://other.example" })).status).toBe(200);
    },
  );
});
