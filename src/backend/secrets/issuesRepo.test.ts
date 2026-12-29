// RF-CF-16 RF-LP-02 ADR-0049 §3–4 (S3 SRV-2): the GitHub project of the requests is set in Claves de servicios, next
// to its token: with secrets.manage and its confirmation, tested first with the token in use, told to everyone with
// the permission and audited with its before and after. Administración no longer writes it. GitHub is invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { publicSetting } from "@backend/app/publicSetting";
import type { TestApp } from "@backend/app/testApp";
import type { SaveSecretAnswer } from "@shared/secrets/types";
import { fakeGithub, saveToken, secretNotices, secretsApp } from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const saveRepo = async (app: TestApp, repo: unknown): Promise<Response> =>
  app.request("/api/secrets/repo", postJson({ repo }));

const answerOf = async (response: Response): Promise<SaveSecretAnswer> =>
  (await response.json()) as SaveSecretAnswer;

const activity = async (app: TestApp) =>
  (await entriesOf(app.db)).map((entry) => [phraseOf(entry), entry.outcome, entry.outcomeCode]);

describe("the requests' project in Claves de servicios (S3 SRV-2)", () => {
  it("S3 SRV-2: with a key in use, it is tested there first; kept, everyone is told and the screen shows it", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    await saveToken(app);
    app.setNow("2026-12-16T15:01:00.000Z");
    const answer = await answerOf(await saveRepo(app, "dueno/pedidos"));
    expect(answer).toMatchObject({
      isSaved: true,
      data: {
        issuesRepo: "dueno/pedidos",
        notices: [
          {
            text: "Usuario de prueba cambió el proyecto de GitHub de los pedidos de lectores a dueno/pedidos.",
          },
          {},
        ],
      },
    });
    expect(fetcher.mock.calls.slice(3).map(([url]) => url)).toEqual([
      "https://api.github.com/repos/dueno/pedidos",
      "https://api.github.com/repos/dueno/pedidos/labels?per_page=1",
      "https://api.github.com/repos/dueno/pedidos/labels/good%20first%20issue",
    ]);
    expect(await publicSetting(app.db, "issuesRepo")).toBe("dueno/pedidos");
    expect((await activity(app)).at(-1)).toEqual([
      "Cambió el proyecto de GitHub de los pedidos de lectores",
      "done",
      null,
    ]);
  });

  it.each([
    ["the key cannot write there", { write: 403 }, "noAccess"],
    ["GitHub does not answer", { repository: 503 }, "unreachable"],
  ] as const)("S3 SRV-2: %s: not kept, nobody told, the activity says why", async (_, answers, refusal) => {
    const app = await secretsApp();
    fakeGithub();
    await saveToken(app);
    fakeGithub(answers);
    expect(await answerOf(await saveRepo(app, "dueno/pedidos"))).toEqual({ isSaved: false, refusal });
    expect(await publicSetting(app.db, "issuesRepo")).toBe("someone/somewhere");
    expect(await secretNotices(app.db)).toHaveLength(1);
    expect((await activity(app)).at(-1)).toEqual([
      "Cambió el proyecto de GitHub de los pedidos de lectores",
      "rejected",
      `secret_${refusal === "noAccess" ? "no_access" : "unreachable"}`,
    ]);
  });

  it("S3 SRV-2: the server's env key is the one tested, and a classic one is refused", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "ghp_inventado1234");
    expect(await answerOf(await saveRepo(app, "dueno/pedidos"))).toEqual({
      isSaved: false,
      refusal: "wrongKind",
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("RF-LP-02: with no key yet there is nothing to test: it is kept, and the key is tested there later", async () => {
    const app = await secretsApp();
    await app.db.deleteFrom("public_setting").execute();
    const fetcher = fakeGithub();
    expect(await answerOf(await saveRepo(app, "dueno/pedidos"))).toMatchObject({ isSaved: true });
    expect(fetcher).not.toHaveBeenCalled();
    await saveToken(app);
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.github.com/repos/dueno/pedidos");
  });

  it.each([["pedidos"], ["dueno/.."], [""], [7]])("RF-LP-02: %j is no project (400)", async (repo) => {
    const app = await secretsApp();
    expect((await saveRepo(app, repo)).status).toBe(400);
  });
});

describe("who may change it (S3 SRV-2, ADR-0047 §8)", () => {
  it("S3 SRV-2: Administración's «Datos públicos» refuses it, and it stays as it was", async () => {
    const app = await secretsApp();
    const response = await app.request("/api/admin/publicData", postJson({ issuesRepo: "otro/pedidos" }));
    expect(response.status).toBe(400);
    expect(await publicSetting(app.db, "issuesRepo")).toBe("someone/somewhere");
  });
});
