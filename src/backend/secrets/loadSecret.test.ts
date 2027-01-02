// P-23 RF-CF-16 ADR-0049 §3 (plan T3): loading, replacing and deleting the GitHub token from the secrets screen. The
// answer never carries the value; each change leaves the notice for everyone with secrets.manage; the file rules over
// env. GitHub is an invented fetch.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { SecretsData } from "@shared/secrets/types";
import {
  deleteToken,
  fakeGithub,
  madeUpToken,
  saveToken,
  savedToken,
  secretNotices,
  secretsApp,
} from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const github = { id: "githubIssuesToken", name: "la clave de GitHub de los pedidos de lectores" } as const;
const ais = [
  { id: "photoGeminiKey", name: "la clave de Google de la lectura de fotos", state: "missing" },
  { id: "photoClaudeKey", name: "la clave de Anthropic de la lectura de fotos", state: "missing" },
  {
    id: "recipeClaudeKey",
    name: "la clave de Anthropic de las listas de proveedores",
    state: "missing",
  },
  { id: "recipeGeminiKey", name: "la clave de Google de las listas de proveedores", state: "missing" },
] as const;
const screen = async (app: Awaited<ReturnType<typeof secretsApp>>): Promise<SecretsData> =>
  (await app.request("/api/secrets/secrets")).json() as Promise<SecretsData>;

describe("the secrets screen", () => {
  it("RF-CF-16 ADR-0049 §3.6: missing, only in the server's env, or loaded on a day; never the value", async () => {
    const app = await secretsApp();
    expect(await screen(app)).toEqual({
      secrets: [{ ...github, state: "missing" }, ...ais],
      issuesRepo: "someone/somewhere",
      ai: null,
      recipeModel: null,
      notices: [],
    });
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    expect((await screen(app)).secrets).toEqual([{ ...github, state: "server" }, ...ais]);
    fakeGithub();
    await saveToken(app);
    const text = JSON.stringify(await screen(app));
    expect(JSON.parse(text)).toMatchObject({
      secrets: [{ ...github, state: "loaded", loadedAt: "2026-12-16T15:00:00.000Z" }, ...ais],
    });
    expect(text).not.toContain(madeUpToken);
  });

  it("S3 SRV-8: an empty file is not shown as loaded: the screen says the server's env one is in use", async () => {
    const app = await secretsApp();
    mkdirSync(secretsDirOf(app.filesDir), { recursive: true });
    writeFileSync(join(secretsDirOf(app.filesDir), "github-issues-token"), "");
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    expect((await screen(app)).secrets).toEqual([{ ...github, state: "server" }, ...ais]);
  });

  it("RF-LP-02: without the requests' repository the screen says so", async () => {
    const app = await secretsApp();
    await app.db.deleteFrom("public_setting").execute();
    expect((await screen(app)).issuesRepo).toBeNull();
  });
});

describe("loading and replacing the GitHub token", () => {
  it("ADR-0049 §3.1–§3.4: tested, kept in its file, the answer is the screen without the value and with its notice", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    const response = await saveToken(app);
    const text = await response.text();
    expect(text).not.toContain(madeUpToken);
    expect(JSON.parse(text)).toMatchObject({
      isSaved: true,
      data: {
        secrets: [{ ...github, state: "loaded", loadedAt: "2026-12-16T15:00:00.000Z" }, ...ais],
        notices: [
          {
            place: "secrets",
            text: "Usuario de prueba cargó la clave de GitHub de los pedidos de lectores.",
          },
        ],
      },
    });
    expect(await savedToken(app)).toBe(madeUpToken);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${madeUpToken}`);
  });

  it("ADR-0049 §3.4: replacing one, also the server's env one, tells everyone who replaced it", async () => {
    const app = await secretsApp();
    fakeGithub();
    await saveToken(app);
    app.setNow("2026-12-16T15:01:00.000Z");
    await saveToken(app, "github_pat_otro5678");
    expect(await savedToken(app)).toBe("github_pat_otro5678");
    const fresh = await secretsApp();
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    await saveToken(fresh);
    expect([await secretNotices(app.db), await secretNotices(fresh.db)]).toEqual([
      [
        "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
        "Usuario de prueba cargó la clave de GitHub de los pedidos de lectores.",
      ],
      ["Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores."],
    ]);
  });

  it("ADR-0049 §3.6: the file rules over env", async () => {
    const app = await secretsApp();
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    fakeGithub();
    await saveToken(app);
    expect((await screen(app)).secrets[0]?.state).toBe("loaded");
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it is tested and told once", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    await saveToken(app, madeUpToken, { "Idempotency-Key": "load-once" });
    const again = await saveToken(app, madeUpToken, { "Idempotency-Key": "load-once" });
    expect([again.status, fetcher.mock.calls.length, (await secretNotices(app.db)).length]).toEqual([
      200, 3, 1,
    ]);
  });
});

describe("deleting the GitHub token", () => {
  it("ADR-0049 §3.4 §3.6: its file goes, everyone is told, and an env value stays in use", async () => {
    const app = await secretsApp();
    fakeGithub();
    await saveToken(app);
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    app.setNow("2026-12-16T15:01:00.000Z");
    const data = (await (await deleteToken(app)).json()) as SecretsData;
    expect(data.secrets).toEqual([{ ...github, state: "server" }, ...ais]);
    expect(data.notices[0]?.text).toBe(
      "Usuario de prueba borró la clave de GitHub de los pedidos de lectores.",
    );
    expect(await savedToken(app)).toBeUndefined();
  });

  it("RF-CF-16: with nothing loaded there is nothing to delete nor to tell", async () => {
    const app = await secretsApp();
    const data = (await (await deleteToken(app)).json()) as SecretsData;
    expect([data.secrets, data.notices]).toEqual([[{ ...github, state: "missing" }, ...ais], []]);
  });
});
