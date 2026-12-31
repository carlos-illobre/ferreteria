// ADR-0034 §1: each provider's key is kept beside the other's: loading one, or choosing a model of the other provider,
// deletes none, and each model is tried with its own. The providers are invented.
import { expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { aiUse } from "@backend/reading/aiInUse";
import { claudeText, fakeAi } from "@backend/reading/aiFixtures";
import { secretsApp } from "./secretsFixtures";

it("ADR-0034 §1: the two keys side by side, and from one provider to the other", async () => {
  vi.stubEnv("AI_READER", "");
  const app = await secretsApp();
  const ai = await fakeAi(claudeText("{}"));
  const send = async (path: string, body: unknown): Promise<void> => {
    const answer = await app.request(`/api/secrets/${path}`, postJson(body));
    expect(await answer.json()).toMatchObject({ isSaved: true });
  };
  await send("model", { model: "gemini-3.5-flash-lite" });
  await send("save", { secret: "photoGeminiKey", value: "clave-de-google" });
  await send("save", { secret: "photoClaudeKey", value: "clave-de-anthropic" });
  expect(await aiUse(app)).toEqual({ provider: "google" });
  await send("model", { model: "claude-sonnet-5-6" });
  expect(await aiUse(app)).toEqual({ provider: "anthropic" });
  expect(ai.asked.map(({ key }) => key)).toEqual([
    "clave-de-google",
    "clave-de-anthropic",
    "clave-de-anthropic",
  ]);
  expect(ai.asked.slice(1).map(({ body }) => body["model"])).toEqual([
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
  ]);
  const dir = secretsDirOf(app.filesDir);
  expect([
    await readSecret(dir, "photo-gemini-key", {}),
    await readSecret(dir, "photo-claude-key", {}),
  ]).toEqual(["clave-de-google", "clave-de-anthropic"]);
  // The one no longer used can be deleted; the other goes on.
  expect((await app.request("/api/secrets/delete", postJson({ secret: "photoGeminiKey" }))).status).toBe(200);
  expect(await readSecret(dir, "photo-gemini-key", {})).toBeUndefined();
  expect(await aiUse(app)).toEqual({ provider: "anthropic" });
  ai.close();
});
