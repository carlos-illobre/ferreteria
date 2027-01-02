// RF-LP-04, ADR-0025 §3: a parser asked for and delivered that does not read the sheet.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ShippedRecipe } from "./shippedRecipes";
import { pendingApp } from "./pendingFixtures";
import { github, started } from "./onStartFixtures";
import { testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
// RF-CF-27: the task of the day asks GitHub about the key too: not what is counted here.
vi.mock("@backend/app/checkSecretExpiry", () => ({ checkSecretExpiry: async () => undefined }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const anomalies = (app: ListsApp) => app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
const reading = { timeout: 20_000 };

describe("the parser delivered that does not read the sheet (RF-LP-04, ADR-0025 §3)", reading, () => {
  it("RF-LP-04: its issue closed, the sheet says the new parser does not read it and the issue gets a comment", async () => {
    const fetcher = github("closed");
    const app = await pendingApp(true);
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    const [list] = (await started(app)).lists;
    expect(list?.parserRequest).toEqual({ on: "16/12", state: "notRecognized" });
    expect(await anomalies(app)).toEqual([{ type: "sheetWithoutParser", closed_at: null }]);
    const [url, init] = fetcher.mock.calls[1] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues/7/comments");
    expect(String(init?.body)).toContain("no reconoce la planilla real");
  });

  it.each([
    ["RF-LP-04: its issue still open, the parser is not delivered yet: it waits", () => github("open")],
    ["ADR-0025 §4: GitHub not reachable: it is tried at the next start", () => github("closed", 500)],
    ["ADR-0025 §4: without the token nothing is asked", () => vi.stubGlobal("fetch", vi.fn())],
  ])("%s", async (_, setUp) => {
    vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
    setUp();
    const app = await pendingApp(true);
    expect((await started(app)).lists[0]?.parserRequest).toEqual({ on: "16/12", state: "waiting" });
  });

  it("RF-LP-04: a sheet whose parser was not asked for asks GitHub nothing", async () => {
    const fetcher = github("closed");
    await started(await pendingApp());
    expect(fetcher).not.toHaveBeenCalled();
  });
});
