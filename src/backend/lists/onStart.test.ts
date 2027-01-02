// At start (RF-LP-04, ADR-0025 §3 and §5): the pending sheets are tried again with the parsers deployed now, and the
// sheet files no sheet names are deleted.
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ListsData } from "@shared/lists/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { onStart } from "./onStart";
import type { ShippedRecipe } from "./shippedRecipes";
import { pendingApp } from "./pendingFixtures";
import { csvOf, testRecipe, type ListsApp } from "./testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("./shippedRecipes", () => ({ shippedRecipes }));
// RF-CF-27: the task of the day asks GitHub about the key too: not what is counted here.
vi.mock("@backend/app/checkSecretExpiry", () => ({ checkSecretExpiry: async () => undefined }));

afterEach(() => {
  shippedRecipes.splice(0);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// GitHub answers the issue's state, then the comment.
const github = (state: string, commentStatus = 201) => {
  const fetcher = vi.fn<typeof fetch>(async (_, init) =>
    init?.method === "POST"
      ? new Response("{}", { status: commentStatus })
      : new Response(JSON.stringify({ state }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetcher);
  vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
  vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
  return fetcher;
};

// The deploy, the next day: the start, then what it left for once the server listens.
const started = async (app: ListsApp): Promise<ListsData> => {
  const next = "2026-12-17T15:00:00.000Z";
  app.setNow(next);
  await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date(next) }).then((later) => later());
  return (await app.request("/api/lists/lists")).json() as Promise<ListsData>;
};
const anomalies = (app: ListsApp) => app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute();

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
const reading = { timeout: 20_000 };

describe("pending sheets at start (RF-LP-04)", reading, () => {
  // Its supplier has a list already: then nothing is always asked.
  const withList = async (app: ListsApp, isWithVat: 0 | 1 = 0): Promise<void> => {
    const supplier = { id: "bulonera", name: "Bulonera", created_at: "2026-12-01T15:00:00.000Z" };
    await app.db.insertInto("supplier").values(supplier).execute();
    await app.db
      .insertInto("list_import")
      .values({
        ...{ id: "before", supplier_id: "bulonera", file_name: "vieja.csv", day: "2026-12-01" },
        ...{ imported_at: "2026-12-01T15:00:00.000Z", product_count: 0, new_count: 0, up_count: 0 },
        ...{ down_count: 0, gone_count: 0, unread_count: 0, average_change_e2: null },
        ...{ is_with_vat: isWithVat, file_hash: null, list_day: null },
      })
      .execute();
  };

  it("RF-LP-04: one a recipe reads now is imported by itself; its anomaly closes and Planillas shows it imported", async () => {
    const app = await pendingApp(true);
    await withList(app);
    shippedRecipes.push(testRecipe("bulonera", "Bulonera", false));
    const data = await started(app);
    expect(data.lists).toEqual([
      expect.objectContaining({
        supplier: "Bulonera",
        file: "Precios Bulonera.csv",
        state: "new",
        productCount: 2,
        vat: { label: "Sin IVA", source: "lo dice la planilla" },
        parserRequest: { on: "16/12", state: "imported" },
      }),
    ]);
    expect(await anomalies(app)).toEqual([
      { type: "sheetWithoutParser", closed_at: "2026-12-17T15:00:00.000Z" },
    ]);
    expect(data.lastImport).toMatchObject({ supplier: "Bulonera", newCount: 2 });
  });

  it("RF-LP-21: of a supplier without a list, it asks first: nobody is there to say it", async () => {
    const app = await pendingApp();
    shippedRecipes.push(testRecipe("bulonera", "Bulonera", false));
    const data = await started(app);
    expect(data.lists).toMatchObject([{ state: "pending" }]);
    expect(data.unfinished).toMatchObject([
      { step: "question", text: "¿Cuánto cuesta este producto según la planilla?" },
    ]);
  });

  it("RF-LP-20: one that waited while a newer list came in never applies itself: it asks", async () => {
    const app = await pendingApp();
    shippedRecipes.push(testRecipe("bulonera", "Bulonera"));
    await withList(app);
    await app.db
      .updateTable("list_import")
      .set({ imported_at: "2026-12-16T18:00:00.000Z" })
      .where("id", "=", "before")
      .execute();
    const data = await started(app);
    expect(data.unfinished).toMatchObject([{ step: "older", text: "Es más vieja que la lista vigente." }]);
    expect(data.lastImport).toMatchObject({ newCount: 0 });
  });

  it.each([
    ["RF-LP-04, RF-LP-06: the previous answer of the format is taken (con IVA)", 1 as const, "Con IVA"],
    ["RF-LP-04, RF-LP-06: the previous answer of the format is taken (sin IVA)", 0 as const, "Sin IVA"],
  ])("%s", async (_, previous, label) => {
    const app = await pendingApp();
    await withList(app, previous);
    shippedRecipes.push(testRecipe("bulonera", "Bulonera", null));
    await app.db
      .insertInto("parser_vat")
      .values({ parser_id: "bulonera", is_with_vat: previous, answered_at: "2026-12-01T15:00:00.000Z" })
      .execute();
    const [list] = (await started(app)).lists;
    expect(list?.vat).toEqual({ label, source: "la respuesta anterior de este formato" });
    expect(list?.parserRequest).toBeUndefined();
  });

  it("RF-LP-04: with no parser for it yet, it stays pending and its anomaly open", async () => {
    const app = await pendingApp();
    shippedRecipes.push(testRecipe("erpa", "ERPA"));
    expect((await started(app)).lists).toMatchObject([{ state: "pending" }]);
    expect(await anomalies(app)).toEqual([{ type: "sheetWithoutParser", closed_at: null }]);
  });

  it("CU-04: recognised now by two parsers, it is rejected with its anomaly", async () => {
    const app = await pendingApp();
    shippedRecipes.push(testRecipe("bulonera", "Bulonera"), {
      ...testRecipe("bulonera", "Otro"),
      formatId: "otro",
    });
    expect((await started(app)).lists).toMatchObject([{ state: "rejected" }]);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["sheetWithoutParser", "sheetTwoParsers"]);
    // RF-AN-01: Anomalías shows what the file has.
    expect(
      (await shownAnomalies(app)).find(({ title }) => title === "Dos lectores reconocen la planilla"),
    ).toMatchObject({
      detail: {
        type: "parser",
        facts: [
          ["Hojas", "1"],
          ["Filas", expect.any(String)],
        ],
      },
    });
  });
});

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

describe("sheet files at start (ADR-0025 §5)", reading, () => {
  it("RF-LP-18: a sheet file no sheet names is deleted; the named ones and other files stay", async () => {
    const app = await pendingApp();
    const [named] = readdirSync(app.filesDir);
    const unanswered = (await (await app.upload(csvOf([["otra", "lista"]]))).json()) as { file: string };
    const photo = `${"b".repeat(64)}.webp`;
    writeFileSync(join(app.filesDir, photo), "photo");
    await started(app);
    expect(readdirSync(app.filesDir).sort()).toEqual([named, photo].sort());
    expect(readdirSync(app.filesDir)).not.toContain(unanswered.file);
  });
});
