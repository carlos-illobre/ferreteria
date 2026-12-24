// RF-CF-16 ADR-0049 §3.4 (S3 SRV-1, SRV-7, SRV-13): a secret never changes without its notice to everyone with
// secrets.manage, and the activity says what really happened: a change that fails on the way leaves the secret as
// it was; deleting what was never loaded from the screen is refused; two saves at once are one after the other.
// GitHub is an invented fetch.
import { statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { openNotice } from "@backend/app/openNotice";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { TestApp } from "@backend/app/testApp";
import {
  deleteToken,
  fakeGithub,
  madeUpToken,
  saveToken,
  savedToken,
  secretNotices,
  secretsApp,
} from "./secretsFixtures";

vi.mock("@backend/app/openNotice", { spy: true });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const activity = async (app: TestApp) =>
  (await entriesOf(app.db)).map((entry) => [phraseOf(entry), entry.outcome, entry.outcomeCode]);

const fileDate = ({ filesDir }: TestApp): number =>
  statSync(join(secretsDirOf(filesDir), "github-issues-token")).mtimeMs;

const noticeFailsOnce = () => vi.mocked(openNotice).mockRejectedValueOnce(new Error("database is locked"));

describe("a change that fails on the way (S3 SRV-1)", () => {
  it("S3 SRV-1: loading: no key is kept, no notice, and the activity's «rejected» is true", async () => {
    const app = await secretsApp();
    fakeGithub();
    noticeFailsOnce();
    expect((await saveToken(app)).status).toBe(500);
    expect([await savedToken(app), await secretNotices(app.db)]).toEqual([undefined, []]);
    expect(await activity(app)).toEqual([
      ["Cargó la clave de GitHub de los pedidos de lectores", "rejected", "server_failure"],
    ]);
  });

  it("S3 SRV-1: replacing: the key in use stays, with its date", async () => {
    const app = await secretsApp();
    fakeGithub();
    await saveToken(app);
    const loadedAt = fileDate(app);
    app.setNow("2026-12-16T15:01:00.000Z");
    noticeFailsOnce();
    expect((await saveToken(app, "github_pat_otro5678")).status).toBe(500);
    expect([await savedToken(app), fileDate(app), (await secretNotices(app.db)).length]).toEqual([
      madeUpToken,
      loadedAt,
      1,
    ]);
  });

  it("S3 SRV-1: deleting: the key stays", async () => {
    const app = await secretsApp();
    fakeGithub();
    await saveToken(app);
    noticeFailsOnce();
    expect((await deleteToken(app)).status).toBe(500);
    expect([await savedToken(app), (await secretNotices(app.db)).length]).toEqual([madeUpToken, 1]);
  });
});

describe("what the activity says of a deletion (S3 SRV-7, RF-AU-10)", () => {
  it("S3 SRV-7: deleting a key the screen never loaded (only in env) is refused, and env's stays in use", async () => {
    const app = await secretsApp();
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-env-token");
    expect((await deleteToken(app)).status).toBe(200);
    expect(await activity(app)).toEqual([
      ["Borró la clave de GitHub de los pedidos de lectores", "rejected", "secret_not_loaded"],
    ]);
    expect(await secretNotices(app.db)).toEqual([]);
  });
});

describe("two saves at once (S3 SRV-13)", () => {
  it("S3 SRV-13: the second replaces what the first loaded, and everyone is told so; the last one stays", async () => {
    const app = await secretsApp();
    fakeGithub();
    await Promise.all([saveToken(app, "github_pat_primera1111"), saveToken(app, "github_pat_segunda2222")]);
    // Both at the same instant: in any order.
    expect((await secretNotices(app.db)).sort()).toEqual([
      "Usuario de prueba cargó la clave de GitHub de los pedidos de lectores.",
      "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
    ]);
    expect(await savedToken(app)).toBe("github_pat_segunda2222");
  });

  it("S3 SRV-13: a change that failed does not hold the next one", async () => {
    const app = await secretsApp();
    fakeGithub();
    noticeFailsOnce();
    const [failed, next] = await Promise.all([saveToken(app), saveToken(app, "github_pat_segunda2222")]);
    expect([failed.status, next.status, await savedToken(app)]).toEqual([500, 200, "github_pat_segunda2222"]);
  });
});
