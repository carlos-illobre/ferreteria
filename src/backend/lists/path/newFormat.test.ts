// CU-04 RF-LP-02 RF-LP-21 ADR-0067 §7 §9: a sheet of a format nobody knows, from its upload to its prices, with the scripted AI: what it
// asks, in which order, and what is left for the next month.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as writers from "@backend/reading/writerInUse";
import { events } from "@backend/app/events";
import { onStart } from "../onStart";
import { listed, listsApp, postJson } from "../testLists";
import { pathNow, questionOf, say, sayAll, sayAs, sendSheet, unknownRows, until } from "./pathFixtures";

vi.mock("../shippedRecipes", () => ({ shippedRecipes: [] }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const reading = { timeout: 60_000 };

describe("a format nobody knows (RF-LP-02)", reading, () => {
  it("RF-LP-02 RF-LP-21: it is received, asks what it could not know and what decides the money, and is imported", async () => {
    const heard = vi.spyOn(events, "sendAll");
    const app = await listsApp();
    const { sheetId, step } = await sendSheet(app, unknownRows());
    expect(step).toEqual({ kind: "queued", isFirstTime: true });
    // The AI's own doubt, with options of the sheet.
    expect(await questionOf(app, sheetId)).toMatchObject({
      ask: "¿Qué precio nos cobra el proveedor?",
      options: [{ text: "El de la columna «Gremio»" }, { text: "El de la columna «Lista»" }],
      other: { label: "Ninguno de estos" },
    });
    await say(app, sheetId, "Gremio");
    // With that said, it is written again; then, whose list it is.
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toBe("¿De qué proveedor es esta lista?"),
      20_000,
    );
    expect((await questionOf(app, sheetId)).options).toMatchObject([
      { text: "Sur", note: "Proveedor nuevo" },
    ]);
    await say(app, sheetId, "Sur");
    const price = await questionOf(app, sheetId);
    expect(price).toMatchObject({
      ...{ ask: "¿Cuánto cuesta este producto según la planilla?", turn: { at: 1, of: 3 }, canPoint: true },
      options: [
        { note: "Columna «Lista»", isMoney: true },
        { note: "Columna «Gremio»", isMoney: true },
      ],
      piece: { head: 2, marked: [2, 3] },
    });
    const done = await sayAll(app, sheetId);
    expect(done).toMatchObject({
      supplier: "Sur",
      step: {
        kind: "imported",
        result: { productCount: 20, newCount: 20, unreadCount: 0, kept: [], gone: [] },
      },
    });
    const prices = await app.db
      .selectFrom("product")
      .select(["code", "list_price_e4"])
      .orderBy("code")
      .execute();
    expect(prices[0]).toEqual({ code: "T0", list_price_e4: 2_000_000 });
    expect(
      heard.mock.calls.filter(([name]) => name === "listSheetChanged").map(([, data]) => data),
    ).toContainEqual(expect.objectContaining({ sheetId, step: "imported" }));
    expect((await listed(app)).unfinished).toEqual([]);
  });

  it("RF-LP-02 RF-LP-21: the next list of that format uses its recipe, without the AI nor what was already said", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    await say(app, sheetId, "Sur");
    await sayAll(app, sheetId);
    const recipe = await app.db.selectFrom("list_recipe").selectAll().executeTakeFirstOrThrow();
    expect(recipe).toMatchObject({ version: 1, state: "current", model: "invented" });
    expect(JSON.parse(recipe.told)).toMatchObject([{ answered: "El de la columna «Gremio»" }]);
    expect(recipe.second).not.toBeNull();
    const asked = vi.spyOn(writers, "writerInUse");
    app.setNow("2026-12-17T15:00:00.000Z");
    const next = await app.importSheet(
      unknownRows((value) => value * 1.1),
      { fileName: "Lista Sur enero.csv" },
    );
    expect(next.kind).toBe("imported");
    expect(asked).not.toHaveBeenCalled();
  });
});

describe("who answers (RF-LP-21)", reading, () => {
  it("RF-LP-21: «No sé» leaves it for anybody who may import lists, and says who it was", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    const path = await say(app, sheetId, { kind: "unknown" });
    expect(path.step).toMatchObject({ question: { unknownBy: "Alguien" } });
    expect(await (await app.request("/api/lists/unanswered")).json()).toEqual({ count: 1 });
    expect((await listed(app)).unfinished).toMatchObject([
      {
        ...{ sheetId, step: "question", text: "¿Qué precio nos cobra el proveedor? Alguien no sabe." },
        next: "La puede contestar cualquiera que importe listas.",
      },
    ]);
  });

  it("RF-LP-21: an answer to a question that is no longer there changes nothing; nor one that is none of its options", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    const { id: questionId } = await questionOf(app, sheetId);
    const late = { sheetId, questionId: "question-0", answer: { kind: "unknown" } } as const;
    expect((await sayAs(app, late)).status).toBe(409);
    const odd = { sheetId, questionId, answer: { kind: "option", id: "x" } } as const;
    expect((await sayAs(app, odd)).status).toBe(400);
    expect((await sayAs(app, { ...late, sheetId: "otra" })).status).toBe(404);
  });

  it("RF-LP-21: an answer against what both recipes read is asked again with another product; said twice, the recipe is written again", async () => {
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await say(app, sheetId, "Gremio");
    await vi.waitFor(
      async () => expect((await questionOf(app, sheetId)).ask).toContain("proveedor es"),
      20_000,
    );
    await say(app, sheetId, { kind: "other", text: "  Tornillos   del Sur " });
    const first = await questionOf(app, sheetId);
    await say(app, sheetId, "«Lista»");
    const again = await questionOf(app, sheetId);
    expect(again.notice).toContain("no es lo que leímos");
    expect(again.product).not.toEqual(first.product);
    const { step } = await say(app, sheetId, "«Lista»");
    expect(["queued", "processing"]).toContain(step.kind);
    await until(app, sheetId, "question");
    expect((await pathNow(app, sheetId)).supplier).toBe("Tornillos del Sur");
    const { work } = await app.db.selectFrom("sheet_path").select("work").executeTakeFirstOrThrow();
    expect(JSON.parse(work).told.at(-1).answered).toBe("El precio que pagamos está en la columna «Lista».");
  });
});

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
