// The contract version (RF-GE-04, ADR-0041 §3) on a bare Hono app whose contract is number 7.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { createAnswerError } from "./answerError";
import { createApiVersionCheck } from "./apiVersionCheck";

const app = new Hono()
  .use(createApiVersionCheck({ current: 7, isExempt: (path) => path === "/late" }))
  .get("/late", (c) => c.json("served"))
  .get("/screen", (c) => c.json("served"))
  .onError(createAnswerError());

describe("createApiVersionCheck", () => {
  it.each([
    ["the current version", { "X-Api-Version": "7" }, 200],
    ["the previous version", { "X-Api-Version": "6" }, 200],
    ["no version (health check, EventSource)", {}, 200],
    ["an older version", { "X-Api-Version": "5" }, 426],
    ["a version this server does not know", { "X-Api-Version": "8" }, 426],
    ["an empty version", { "X-Api-Version": "" }, 426],
  ])("RF-GE-04, ADR-0041 §3: a client with %s gets %s", async (_, headers, status) => {
    const response = await app.request("/screen", { headers });
    expect(response.status).toBe(status);
  });

  it("ADR-0060 §4: a path the host exempts serves any version", async () => {
    expect((await app.request("/late", { headers: { "X-Api-Version": "5" } })).status).toBe(200);
  });

  it("RF-GE-04: the 426 tells the client to reload", async () => {
    const response = await app.request("/screen", { headers: { "X-Api-Version": "5" } });
    expect(await response.json()).toEqual({
      code: "version_outdated",
      message: "The app has a new version: reload it.",
    });
  });
});
