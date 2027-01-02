// ADR-0067 §9, RF-CF-16: the AI of the suppliers' lists has its own model and its own keys, apart from the photos': tested, kept and told
// in the same way. Google and Anthropic are an invented fetch.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { writerInUse } from "@backend/reading/writerInUse";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import type { SaveSecretAnswer, SecretsData } from "@shared/secrets/types";
import { postJson } from "@backend/app/postJson";
import { secretsApp } from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

type App = Awaited<ReturnType<typeof secretsApp>>;
const key = "clave-inventada-de-las-listas-1234";

const answering = (status: number) => {
  const fetcher = vi.fn<typeof fetch>(async () => new Response("{}", { status }));
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
};
const send = async (app: App, path: string, body: object): Promise<SaveSecretAnswer> =>
  (await app.request(`/api/secrets/${path}`, postJson(body))).json() as Promise<SaveSecretAnswer>;
const runOf = ({ db, filesDir }: App) => ({ db, filesDir, clock: () => new Date("2027-01-02T12:00:00Z") });

describe("the AI of the suppliers' lists (ADR-0067 §9)", () => {
  it("RF-CF-16: a model chosen and its key: only then there is who writes the recipes", async () => {
    vi.stubEnv("AI_READER", "");
    const asked = answering(200);
    const app = await secretsApp();
    expect(await writerInUse(runOf(app))).toBeNull();
    expect(await send(app, "recipeModel", { model: "claude-opus-5-6" })).toMatchObject({
      isSaved: true,
      data: {
        recipeModel: "claude-opus-5-6",
        notices: [{ text: expect.stringContaining("Claude Opus 5.6 para las listas") }],
      },
    });
    // Without a key there is nothing to try it with.
    expect(asked).not.toHaveBeenCalled();
    expect(await writerInUse(runOf(app))).toBeNull();
    await send(app, "save", { secret: "recipeClaudeKey", value: key });
    expect(JSON.parse(String(asked.mock.calls[0]?.[1]?.body))).toMatchObject({ model: "claude-opus-5-6" });
    const shown = (await (await app.request("/api/secrets/secrets")).json()) as SecretsData;
    expect(shown.secrets.find(({ id }) => id === "recipeClaudeKey")?.ending).toBe("1234");
    expect(await writerInUse(runOf(app))).toMatchObject({ model: "claude-opus-5-6", mostUsdE6: 1_000_000 });
  });

  it("RF-CF-16: a key that can not be read is as if it were not there", async () => {
    vi.stubEnv("AI_READER", "");
    answering(200);
    const app = await secretsApp();
    await send(app, "recipeModel", { model: "claude-opus-5-6" });
    mkdirSync(join(secretsDirOf(app.filesDir), String(secretCatalog.recipeClaudeKey.file)), {
      recursive: true,
    });
    expect(await writerInUse(runOf(app))).toBeNull();
  });

  it("ADR-0034 §1: with its key loaded, another model is tried with it; refused, the one there was stays", async () => {
    const app = await secretsApp();
    await send(app, "recipeModel", { model: "claude-opus-5-6" });
    await writeSecret(secretsDirOf(app.filesDir), "recipe-claude-key", key);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answering(404);
    expect(await send(app, "recipeModel", { model: "claude-sonnet-5-6" })).toEqual({
      ...{ isSaved: false, refusal: "noModel" },
    });
    // The one it has is not tried again.
    expect(await send(app, "recipeModel", { model: "claude-opus-5-6" })).toMatchObject({ isSaved: true });
  });

  it("ADR-0067 §9: Google's key is tried with Google's model, whatever is chosen", async () => {
    const asked = answering(200);
    const app = await secretsApp();
    await send(app, "save", { secret: "recipeGeminiKey", value: key });
    expect(String(asked.mock.calls[0]?.[0])).toContain("gemini-4-neon:generateContent");
  });
});
