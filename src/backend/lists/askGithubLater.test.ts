// RF-LP-04, ADR-0025 §3 (S3 SRV-4): GitHub is asked about the sheets waiting on their parser's issue only once the
// server listens, so the start never waits on it; what it answers late changes a sheet only while it still waits on
// that same issue. GitHub is an invented fetch.
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { onStart } from "./onStart";
import type { ParserContract } from "./parserContract";
import { listsApp, sheetOf, type ListsApp } from "./testLists";

vi.mock("./parsers", () => ({ parsers: [] as ParserContract[] }));
// RF-CF-27: the task of the day asks GitHub about the key too: not what is counted here.
vi.mock("@backend/app/checkSecretExpiry", () => ({ checkSecretExpiry: async () => undefined }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// A sheet no parser reads, waiting on issue 7.
const waitingApp = async (): Promise<ListsApp> => {
  vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
  vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
  const app = await listsApp();
  await saveIssuesRepo(app.db);
  await app.importSheet(sheetOf("bulonera", [["B1", "Bulón 1/4", 10]]), { fileName: "Precios Bulonera.csv" });
  await app.db
    .updateTable("supplier_sheet")
    .set({
      parser_requested_at: "2026-12-16T15:00:00.000Z",
      parser_request_state: "waiting",
      parser_issue_number: 7,
    })
    .execute();
  return app;
};

const startOf = (app: ListsApp) => onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date() });

describe("GitHub after listening (S3 SRV-4)", { timeout: 20_000 }, () => {
  it("S3 SRV-4: the start never waits on GitHub, not even when it never answers: it is asked afterwards", async () => {
    let asked = (): void => undefined;
    const isAsked = new Promise<void>((resolve) => (asked = resolve));
    const silent = vi.fn<typeof fetch>(() => {
      asked();
      return new Promise<Response>(() => undefined);
    });
    vi.stubGlobal("fetch", silent);
    const afterListen = await startOf(await waitingApp());
    expect(silent).not.toHaveBeenCalled();
    void afterListen();
    await isAsked;
    expect(silent).toHaveBeenCalledOnce();
  });

  it("S3 SRV-4: asked again meanwhile (another issue), the old issue's late answer changes nothing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ state: "closed" }), { status: 200 })),
    );
    const app = await waitingApp();
    const afterListen = await startOf(app);
    await app.db.updateTable("supplier_sheet").set({ parser_issue_number: 8 }).execute();
    await afterListen();
    const sheet = await app.db.selectFrom("supplier_sheet").select("parser_request_state").executeTakeFirst();
    expect(sheet).toEqual({ parser_request_state: "waiting" });
  });
});
