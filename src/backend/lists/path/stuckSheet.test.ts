// CU-04 RF-LP-02 RF-LP-21 ADR-0067 §7 §9: a sheet of a format nobody knows, that does not go on by itself: without the key,
// unreadable, past the cap, or cut by a restart.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onStart } from "../onStart";
import { listed, listsApp, postJson } from "../testLists";
import { sendSheet, unknownRows, until } from "./pathFixtures";

vi.mock("../shippedRecipes", () => ({ shippedRecipes: [] }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const reading = { timeout: 60_000 };

describe("what does not go on (RF-LP-02)", reading, () => {
  it("RF-LP-02: without the AI's key it waits and says who can load it; loaded, it goes on by itself at the next start", async () => {
    vi.stubEnv("AI_READER", "");
    const app = await listsApp();
    const { sheetId, step } = await sendSheet(app, unknownRows());
    expect(step).toMatchObject({ kind: "noKey", canUseReader: false });
    expect((await listed(app)).unfinished[0]?.text).toContain("Falta la clave");
    vi.stubEnv("AI_READER", "invented");
    const start = { db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-16T15:00:00.000Z") };
    await (
      await onStart(start)
    )();
    await until(app, sheetId, "question");
    expect(await app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute()).toMatchObject([
      { type: "sheetWithoutParser", closed_at: expect.any(String) },
    ]);
  });

  it("RF-LP-02: one that can not be read says why, and «Probar otra vez» writes it again", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, [["Hola"], ["sin precios"]]);
    const failed = await until(app, sheetId, "failed");
    expect(failed.why).toBe("La planilla no tiene una tabla con códigos y precios.");
    const redo = await app.request("/api/lists/decide", postJson({ sheetId, decision: "redo" }));
    expect(await redo.json()).toMatchObject({ step: { kind: "queued" } });
    await until(app, sheetId, "failed");
    const wrong = await app.request("/api/lists/decide", postJson({ sheetId, decision: "import" }));
    expect(wrong.status).toBe(409);
    await app.request("/api/lists/discard", postJson({ sheetId }));
    expect((await listed(app)).lists).toEqual([]);
    expect(await app.db.selectFrom("sheet_path").select("sheet_id").execute()).toEqual([]);
  });

  it("RNF-23: past the month's cap of AI spending it says so, and nothing is asked", async () => {
    const app = await listsApp();
    await app.db
      .insertInto("param")
      .values({ id: "aiMax", value_e4: 0, updated_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    const { sheetId } = await sendSheet(app, unknownRows());
    expect((await until(app, sheetId, "failed")).why).toContain("tope de gasto");
    expect(await app.db.selectFrom("ai_reading").select("id").execute()).toEqual([]);
  });

  it("ADR-0067 §7: what a restart cuts while it is being written is written again", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await until(app, sheetId, "question");
    const shown = JSON.stringify({ kind: "processing", isFirstTime: true });
    await app.db.updateTable("sheet_path").set({ step: "processing", shown }).execute();
    const start = { db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-16T15:00:00.000Z") };
    await (
      await onStart(start)
    )();
    await until(app, sheetId, "question");
  });
});
