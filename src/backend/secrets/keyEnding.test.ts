// RF-CF-29 ADR-0049 §3.1: of a loaded key of the photos, the screen gets its last 4 characters and nothing else; none of a short
// one nor of another secret; and none of it is anywhere else: the actions' answers, the ones kept for retries, the
// activity, the notices or the log.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import type { TestApp } from "@backend/app/testApp";
import { claudeText, fakeAi, googleRefusal, type FakeAi } from "@backend/reading/aiFixtures";
import type { SecretsData } from "@shared/secrets/types";
import { fakeGithub, saveToken, secretsApp } from "./secretsFixtures";

const key = "QWERTYUIOPASDFGHJKLzxvk";
const logged = vi.fn();
let ai: FakeAi | null = null;

beforeEach(() => {
  for (const level of ["error", "warn", "info", "log"] as const)
    vi.spyOn(console, level).mockImplementation(logged);
});
afterEach(() => {
  ai?.close();
  ai = null;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  logged.mockReset();
});

const screen = async (app: TestApp): Promise<string> => (await app.request("/api/secrets/secrets")).text();
const endings = async (app: TestApp): Promise<(string | undefined)[]> =>
  (JSON.parse(await screen(app)) as SecretsData).secrets
    .filter(({ id }) => !id.startsWith("recipe"))
    .map(({ ending }) => ending);
const send = async (app: TestApp, path: string, body: object): Promise<string> =>
  (await app.request(`/api/secrets/${path}`, postJson(body))).text();

// Every row of every table, as text.
const everyRow = async ({ db }: TestApp): Promise<string> => {
  const tables = (await db.introspection.getTables()).map(({ name }) => name as "public_setting");
  return JSON.stringify(await Promise.all(tables.map((name) => db.selectFrom(name).selectAll().execute())));
};

it("RF-CF-29: a key loaded before shows its ending, without loading it again; the screen says nothing more of it", async () => {
  const app = await secretsApp();
  await writeSecret(secretsDirOf(app.filesDir), "photo-gemini-key", key);
  expect(await endings(app)).toEqual([undefined, "zxvk", undefined]);
  expect(await screen(app)).not.toContain(key.slice(-5));
  expect(await screen(app)).not.toContain(key.slice(0, 4));
});

it.each([
  ["a".repeat(19), undefined],
  ["a".repeat(16) + "bcde", "bcde"],
])("ADR-0049 §3.1: a key too short to hide shows none: %s", async (short, ending) => {
  const app = await secretsApp();
  await writeSecret(secretsDirOf(app.filesDir), "photo-claude-key", short);
  expect(await endings(app)).toEqual([undefined, undefined, ending]);
});

it("ADR-0049 §3.1: GitHub's shows none", async () => {
  const app = await secretsApp();
  fakeGithub();
  await saveToken(app);
  expect(await endings(app)).toEqual([undefined, undefined, undefined]);
});

it("ADR-0049 §3.1: loaded, refused, with another model and deleted, its ending is in no answer, row nor log", async () => {
  const app = await secretsApp();
  ai = await fakeAi(claudeText("{}"));
  const secret = "photoGeminiKey";
  const said = [
    await send(app, "model", { model: "gemini-3.5-flash-lite" }),
    await send(app, "save", { secret, value: key }),
    await send(app, "model", { model: "claude-haiku-5-5" }),
  ];
  expect(await endings(app)).toEqual([undefined, "zxvk", undefined]);
  ai.answers(googleRefusal(403));
  said.push(await send(app, "save", { secret, value: key }), await send(app, "delete", { secret }));
  expect(await endings(app)).toEqual([undefined, undefined, undefined]);
  const elsewhere = [...said, await everyRow(app), JSON.stringify(logged.mock.calls)].join("\n");
  expect(elsewhere).toContain("photoGeminiKey");
  expect(elsewhere).not.toContain("zxvk");
});
