// How a failure answers (ADR-0028 §7): a refusal of the sign-in module, as { code, message } with its status, like
// Ferrebress's own (ADR-0053 §1).
import { Hono } from "hono";
import { expect, it } from "vitest";
import { SigninError } from "@modules/signin/server/signinError";
import { answerError } from "./answerError";

it("ADR-0028 §7, ADR-0053 §1: a SigninError answers its status, code and message", async () => {
  const app = new Hono();
  app.onError(answerError);
  app.get("/", () => {
    throw new SigninError(429, "too_many_attempts", "Too many failed attempts.");
  });
  const response = await app.request("/");
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ code: "too_many_attempts", message: "Too many failed attempts." });
});
