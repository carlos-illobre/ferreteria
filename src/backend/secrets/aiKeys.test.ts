// ADR-0034 §1 and §7, ADR-0049 §3, RF-CF-16: Google's key and the model it reads with, from Claves de servicios: the model and
// the key, tried with it by a minimal generation; another model, with the key in use; each change told and
// audited, never with the key. Google is invented.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import type { TestApp } from "@backend/app/testApp";
import { aiChoice, aiUse } from "@backend/reading/aiInUse";
import {
  fakeAi,
  freeLite,
  aiKeyMadeUp,
  googleRefusal,
  haiku,
  googleText,
  paidLite,
  type FakeAi,
  type AiAnswer,
} from "@backend/reading/aiFixtures";
import type { SaveSecretAnswer } from "@shared/secrets/types";
import { secretNotices, secretsApp } from "./secretsFixtures";

const yes = googleText('{"ok":"sí"}');
let google: FakeAi;
beforeEach(async () => {
  google = await fakeAi(yes);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  google.close();
  vi.restoreAllMocks();
});

const answered = async (app: TestApp, path: string, body: unknown): Promise<SaveSecretAnswer> =>
  (await (await app.request(`/api/secrets/${path}`, postJson(body))).json()) as SaveSecretAnswer;
const saveModel = (app: TestApp, choice: unknown) => answered(app, "model", choice);
const saveKey = (app: TestApp) => answered(app, "save", { secret: "photoGeminiKey", value: aiKeyMadeUp });
const savedKey = ({ filesDir }: TestApp) => readSecret(secretsDirOf(filesDir), "photo-gemini-key", {});
const activity = async (app: TestApp) =>
  (await entriesOf(app.db)).map((entry) => [phraseOf(entry), entry.outcome, entry.outcomeCode]);

const chose = "Eligió el modelo de IA que lee las fotos";
const loaded = "Cargó la clave de Google de la lectura de fotos";

describe("the model and its key", () => {
  it("ADR-0034 §1: without a model the key is tried with the first of its provider; nothing is read until one is chosen", async () => {
    const app = await secretsApp();
    expect(await saveKey(app)).toMatchObject({ isSaved: true, data: { ai: null } });
    expect(google.asked[0]?.url).toContain("gemini-3.5-flash-lite");
    expect(await aiUse(app)).toBeNull();
  });

  it("RF-CF-16 ADR-0049 §3.5: the model, then its key, tried with it; everyone is told; off again without the key", async () => {
    const app = await secretsApp();
    expect(await saveModel(app, freeLite)).toMatchObject({ isSaved: true, data: { ai: freeLite } });
    expect([google.asked.length, await aiUse(app)]).toEqual([0, null]);
    app.setNow("2026-12-16T15:01:00.000Z");
    const saved = JSON.stringify(await saveKey(app));
    expect(JSON.parse(saved)).toMatchObject({ isSaved: true });
    expect(saved).not.toContain(aiKeyMadeUp);
    const [asked] = google.asked;
    expect(asked).toMatchObject({
      url: "/v1beta/models/gemini-3.5-flash-lite:generateContent",
      key: aiKeyMadeUp,
      body: { contents: [{ parts: [{ text: expect.stringContaining("No hay ninguna foto") }] }] },
    });
    expect([await savedKey(app), await aiUse(app)]).toEqual([
      aiKeyMadeUp,
      { provider: "google", plan: "free" },
    ]);
    app.setNow("2026-12-16T15:02:00.000Z");
    await app.request("/api/secrets/delete", postJson({ secret: "photoGeminiKey" }));
    expect([await savedKey(app), await aiUse(app)]).toEqual([undefined, null]);
    expect(await secretNotices(app.db)).toEqual([
      "Usuario de prueba borró la clave de Google de la lectura de fotos.",
      "Usuario de prueba cargó la clave de Google de la lectura de fotos.",
      "Usuario de prueba eligió Gemini 3.5 Flash-Lite, con cuenta gratis, para leer las fotos.",
    ]);
    expect(await activity(app)).toEqual([
      [chose, "done", null],
      [loaded, "done", null],
      ["Borró la clave de Google de la lectura de fotos", "done", null],
    ]);
  });

  const invalid = { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] };
  it.each<[string, AiAnswer, string, string]>([
    ["400 of an invalid key", googleRefusal(400, invalid), "rejected", "secret_rejected"],
    ["400 of something else", googleRefusal(400), "noAccess", "secret_no_access"],
    ["401, as a key just made", googleRefusal(401), "notYet", "secret_not_yet"],
    ["403", googleRefusal(403), "noAccess", "secret_no_access"],
    ["404, a model it no longer has", googleRefusal(404), "noModel", "secret_no_model"],
    ["429", googleRefusal(429), "limited", "secret_limited"],
    ["503", googleRefusal(503), "unreachable", "secret_unreachable"],
  ])("ADR-0049 §3.5: %s: not kept, and the activity says why", async (...[, answer, refusal, code]) => {
    const app = await secretsApp();
    await saveModel(app, freeLite);
    google.answers(answer);
    expect(await saveKey(app)).toEqual({ isSaved: false, refusal });
    expect(await savedKey(app)).toBeUndefined();
    expect((await activity(app)).at(-1)).toEqual([loaded, "rejected", code]);
  });

  it("RNF-31: Google out of reach: not kept", async () => {
    const app = await secretsApp();
    await saveModel(app, freeLite);
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("down")));
    expect(await saveKey(app)).toEqual({ isSaved: false, refusal: "unreachable" });
  });
});

describe("changing the model", () => {
  const other = { model: "gemini-3.8-flash", plan: "free" };

  it("ADR-0034 §1: another model is tried with the key in use; refused, the one there was stays", async () => {
    const app = await secretsApp();
    await saveModel(app, freeLite);
    await saveKey(app);
    google.answers(googleRefusal(404));
    expect(await saveModel(app, other)).toEqual({ isSaved: false, refusal: "noModel" });
    expect(await aiChoice(app.db)).toEqual(freeLite);
    expect((await activity(app)).at(-1)).toEqual([chose, "rejected", "secret_no_model"]);
    google.answers(yes);
    expect(await saveModel(app, other)).toMatchObject({ isSaved: true });
    expect(google.asked.at(-1)?.url).toContain("gemini-3.8-flash");
    expect(await aiChoice(app.db)).toEqual(other);
  });

  it("ADR-0034 §7: only the kind of account changes without asking Google", async () => {
    const app = await secretsApp();
    await saveModel(app, freeLite);
    await saveKey(app);
    expect(await saveModel(app, paidLite)).toMatchObject({ isSaved: true, data: { ai: paidLite } });
    expect([google.asked.length, await aiUse(app)]).toEqual([1, { provider: "google", plan: "paid" }]);
  });

  it.each([
    [{ model: "otro", plan: "free" }],
    [{ model: freeLite.model }],
    [{ ...freeLite, plan: "" }],
    [{ ...haiku, plan: "free" }],
  ])("RNF-30: %j is refused (400)", async (body) => {
    const app = await secretsApp();
    expect((await app.request("/api/secrets/model", postJson(body))).status).toBe(400);
  });

  it("RF-US-29: without a confirmation of who acts nothing changes", async () => {
    const app = await secretsApp();
    await app.db.updateTable("session").set({ confirmed_until: null }).execute();
    expect(await saveModel(app, freeLite)).toMatchObject({ code: "confirm_needed" });
    expect(await aiChoice(app.db)).toBeNull();
  });
});
