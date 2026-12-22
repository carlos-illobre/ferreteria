// How Ferrebress answers the refusals of its modules through the request-guard module (ADR-0054 §2): the access
// module's names the missing permission (ADR-0047 §3); the sign-in module's answers like Ferrebress's own (ADR-0053 §1).
import { Hono } from "hono";
import { expect, it } from "vitest";
import { AccessError } from "@modules/access/server/accessError";
import { SigninError } from "@modules/signin/server/signinError";
import type { AppEnv } from "./appEnv";
import { answerError } from "./requestGuard";

const answerTo = async (error: Error): Promise<Response> => {
  const app = new Hono<AppEnv>();
  app.onError(answerError);
  app.post("/", () => {
    throw error;
  });
  return app.request("/", { method: "POST" });
};

it("ADR-0047 §3: an AccessError answers its refusal with the missing permission", async () => {
  const refusal = { code: "no_permission", message: "You may not do this.", permission: "roles.manage" };
  const response = await answerTo(new AccessError(403, refusal));
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual(refusal);
});

it("ADR-0028 §7, ADR-0053 §1: a SigninError answers its status, code and message", async () => {
  const response = await answerTo(new SigninError(429, "too_many_attempts", "Too many failed attempts."));
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ code: "too_many_attempts", message: "Too many failed attempts." });
});
