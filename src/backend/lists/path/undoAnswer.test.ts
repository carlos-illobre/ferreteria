// RF-LP-21 ADR-0067 §7: «Deshacer» the last answer of a sheet, until it is imported.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { inventedWriter } from "@backend/reading/mocks/inventedWriter";
import * as writers from "@backend/reading/writerInUse";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import type { ShippedRecipe } from "../shippedRecipes";
import { postJson, sheetOf, testRecipe } from "../testLists";
import { importDue } from "./importTimer";
import { pathNow, pathOf, say, sendSheet, unknownRows, until } from "./pathFixtures";
import { queuedSheets } from "./queuedSheets";
import { answered, asking, at, list, priceOf, startOf, undo } from "./undoFixtures";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

beforeEach(() => {
  shippedRecipes.push(testRecipe("erpa", "ERPA"));
  vi.spyOn(queuedSheets, "onImporting").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  shippedRecipes.splice(0);
});

describe("«Deshacer» the last answer (RF-LP-21)", { timeout: 60_000 }, () => {
  it("RF-LP-21: the last answer waits before it imports, and taken back its question comes again", async () => {
    const { app, path } = await answered();
    expect(path).toMatchObject({
      step: { kind: "importing", seconds: 10 },
      undo: { text: "$ 900 (Columna sin título)" },
    });
    app.setNow(at(7));
    expect((await pathNow(app, path.sheetId)).step).toEqual({ kind: "importing", seconds: 3 });
    expect(await (await undo(app, path)).json()).toMatchObject({ step: { kind: "question" }, undo: null });
    await importDue(startOf(app, 30));
    expect(await priceOf(app)).toBe(100);
    expect((await shownEntries(app.db)).at(-1)?.text).toContain("Deshizo su última respuesta");
    // Once: there is no answer now.
    expect((await undo(app, path)).status).toBe(409);
  });

  it("RF-LP-21: the other answer waits again from the start", async () => {
    const { app, path } = await answered();
    app.setNow(at(8));
    await undo(app, path);
    expect((await say(app, path.sheetId, "900")).step).toEqual({ kind: "importing", seconds: 10 });
    expect(await importDue(startOf(app, 12))).toBe(6000);
    expect(await priceOf(app)).toBe(100);
  });

  it("RF-LP-21 RF-AU-05: when it is over it is imported by itself, in the name of whoever answered; then it is late to undo", async () => {
    const { app, path } = await answered();
    expect(await importDue(startOf(app, 10))).toBeNull();
    const entry = (await shownEntries(app.db)).at(-1);
    expect(entry).toMatchObject({ type: "lists.imported", userId: app.userId });
    expect(await priceOf(app)).toBe(900);
    expect(await pathNow(app, path.sheetId)).toMatchObject({ step: { kind: "imported" }, undo: null });
    expect((await undo(app, path)).status).toBe(409);
  });

  it("RF-LP-21: only whoever gave it may take it back", async () => {
    const { app, path } = await answered();
    const { work } = await app.db
      .selectFrom("sheet_path")
      .select("work")
      .where("sheet_id", "=", path.sheetId)
      .executeTakeFirstOrThrow();
    const said = JSON.parse(work) as { last: object };
    const others = JSON.stringify({ ...said, last: { ...said.last, userId: "otra" } });
    await app.db
      .updateTable("sheet_path")
      .set({ work: others })
      .where("sheet_id", "=", path.sheetId)
      .execute();
    expect((await pathNow(app, path.sheetId)).undo).toBeNull();
    expect((await undo(app, path)).status).toBe(409);
  });

  it("RF-LP-20 RF-LP-21: a decision is taken back too; «No sé» is nothing to take back", async () => {
    const { app, sheetId } = await asking(list(-2));
    await app.db.updateTable("sheet_path").set({ step: "older" }).execute();
    expect((await say(app, sheetId, { kind: "unknown" })).undo).toBeNull();
    const old = pathOf(await app.importSheet(sheetOf("erpa", list(3)), { fileName: "ERPA 1-12-2026.csv" }));
    expect(old.step.kind).toBe("older");
    const body = postJson({ sheetId: old.sheetId, decision: "import" });
    const said = (await (await app.request("/api/lists/decide", body)).json()) as SheetPath;
    expect(said).toMatchObject({
      step: { kind: "importing" },
      undo: { text: "Importar la lista más vieja" },
    });
    expect(await (await undo(app, said)).json()).toMatchObject({ step: { kind: "older" } });
  });

  it("RF-LP-02 RF-LP-21: while the AI writes its recipe again: what it writes is for nobody, and nobody waits for it", async () => {
    let go: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (go = resolve));
    const { app, sheetId } = await asking([...list(0), ["", "Taladro", 500] as never]);
    const answer: writers.WriterInUse["answer"] = async (ask, follow) => {
      await held;
      return inventedWriter(ask, follow);
    };
    vi.spyOn(writers, "writerInUse").mockResolvedValue({ model: "m", mostUsdE6: 1000, answer });
    const path = await say(app, sheetId, "Sí, son productos");
    await until(app, sheetId, "processing");
    // Sent again meanwhile, it goes on being written.
    const again = await sendSheet(app, sheetOf("erpa", [...list(0), ["", "Taladro", 500] as never]));
    expect(again.step.kind).toBe("processing");
    expect(await (await undo(app, path)).json()).toMatchObject({ step: { kind: "question" } });
    go();
    const other = await sendSheet(app, unknownRows(), "otra.csv");
    await until(app, other.sheetId, "question");
    expect((await pathNow(app, sheetId)).step.kind).toBe("question");
  });
});
