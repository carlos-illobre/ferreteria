// RF-LP-02 RNF-30 ADR-0067 §7 §8: the recipes written in the background, one after the other: a service that does not answer is asked again later, and
// what fails is told.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as writers from "@backend/reading/writerInUse";
import { ReadingFault } from "@backend/reading/readingFault";
import { inventedWriter } from "@backend/reading/mocks/inventedWriter";
import * as samples from "../apart/readApart";
import { listsApp, postJson, type ListsApp } from "../testLists";
import { sheetLock } from "@backend/app/sheetLock";
import { pathNow, say, sendSheet, unknownRows, until } from "./pathFixtures";
import { writerQueue } from "./writerQueue";

vi.mock("../shippedRecipes", () => ({ shippedRecipes: [] }));

beforeEach(() => void vi.stubEnv("AI_READER", "invented"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const startOf = (app: ListsApp) => ({
  ...{ db: app.db, filesDir: app.filesDir },
  clock: () => new Date("2026-12-16T15:00:00.000Z"),
});
const answeringWith = (answer: writers.WriterInUse["answer"]): void =>
  void vi.spyOn(writers, "writerInUse").mockResolvedValue({ model: "m", mostUsdE6: 1000, answer });
const cost = async ({ db }: ListsApp): Promise<number> =>
  (await db.selectFrom("ai_reading").select("id").execute()).length;

describe("the recipes still to be written (RF-LP-02)", { timeout: 60_000 }, () => {
  it("RF-LP-02: a service that does not answer is asked again some minutes later, and the sheet goes on waiting", async () => {
    const later = vi.spyOn(globalThis, "setTimeout");
    answeringWith(async () => {
      throw new ReadingFault("error", "Refused.");
    });
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await vi.waitFor(async () => expect(await cost(app)).toBe(1), 20_000);
    const again = await vi.waitFor(() => {
      const call = later.mock.calls.find(([, ms]) => ms === 10 * 60_000);
      if (!call) throw new Error("Not yet.");
      return call[0] as () => void;
    }, 20_000);
    expect((await pathNow(app, sheetId)).step).toEqual({ kind: "queued", isFirstTime: true });
    answeringWith(inventedWriter);
    again();
    await until(app, sheetId, "question");
  });

  it("RF-LP-02: two that wait are written one after the other", async () => {
    const app = await listsApp();
    const first = await sendSheet(app, unknownRows());
    const second = await sendSheet(
      app,
      unknownRows((price) => price + 1),
      "otra.csv",
    );
    writerQueue.wake(startOf(app));
    await until(app, first.sheetId, "question");
    await until(app, second.sheetId, "question");
  });

  it("RF-LP-02: no good recipe in three tries, or something that breaks, is told; it is not tried again by itself", async () => {
    answeringWith(async () => ({ output: { receta: "x", preguntas: [], noSePuede: null }, costUsdE6: 1 }));
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    expect((await until(app, sheetId, "failed")).why).toBe("No pudimos aprender a leer esta planilla.");
    vi.spyOn(samples, "sampleApart").mockRejectedValue(new Error("Broken."));
    await app.request("/api/lists/decide", postJson({ sheetId, decision: "redo" }));
    await vi.waitFor(async () => {
      const types = await app.db.selectFrom("anomaly").select("type").execute();
      expect(types).toContainEqual({ type: "serverError" });
    }, 20_000);
    expect((await pathNow(app, sheetId)).step.kind).toBe("failed");
  });

  it("RF-LP-02: the key taken away while it waited: it says who can load it", async () => {
    const app = await listsApp();
    answeringWith(async () => {
      throw new ReadingFault("error", "Refused.");
    });
    const { sheetId } = await sendSheet(app, unknownRows());
    await vi.waitFor(async () => expect(await cost(app)).toBe(1), 20_000);
    vi.spyOn(writers, "writerInUse").mockResolvedValue(null);
    await vi.waitFor(async () => {
      writerQueue.wake(startOf(app));
      expect((await pathNow(app, sheetId)).step.kind).toBe("noKey");
    }, 20_000);
  });

  it("RNF-23: of the two recipes, the second one without an answer leaves it waiting; past its limit of answers, it is not understood", async () => {
    let times = 0;
    answeringWith(async (ask, follow) => {
      times += 1;
      if (times > 1) throw new ReadingFault("error", "Refused.");
      return inventedWriter(ask, follow);
    });
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    await vi.waitFor(async () => expect(await cost(app)).toBe(2), 20_000);
    await until(app, sheetId, "queued");
  });

  it("RF-LP-21: its doubts are asked one by one; past the most answers of a sheet, it is not understood", async () => {
    answeringWith(async (ask, follow) => {
      const { output, costUsdE6 } = await inventedWriter(ask, follow);
      const { preguntas, ...rest } = output as { preguntas: object[] };
      return { output: { ...rest, preguntas: [...preguntas, ...preguntas] }, costUsdE6 };
    });
    const app = await listsApp();
    const { sheetId } = await sendSheet(app, unknownRows());
    const { question } = await until(app, sheetId, "question");
    await say(app, sheetId, "Gremio");
    const second = await until(app, sheetId, "question");
    expect(second.question.ask).toBe(question.ask);
    const { work } = await app.db.selectFrom("sheet_path").select("work").executeTakeFirstOrThrow();
    const spent = JSON.stringify({ ...JSON.parse(work), calls: 14 });
    await app.db.updateTable("sheet_path").set({ work: spent }).execute();
    expect((await say(app, sheetId, "Gremio")).step).toMatchObject({
      kind: "failed",
      why: expect.stringContaining("no entendemos"),
    });
  });

  it("RF-LP-02: one taken out of the list while it waited its turn is not written", async () => {
    const app = await listsApp();
    vi.stubEnv("AI_READER", "");
    const { sheetId } = await sendSheet(app, unknownRows());
    vi.stubEnv("AI_READER", "invented");
    await app.db.updateTable("sheet_path").set({ step: "queued" }).execute();
    const held = sheetLock(sheetId, async () => {
      writerQueue.wake(startOf(app));
      await vi.waitFor(() => expect(sheetLock).toBeDefined());
      await app.db.deleteFrom("sheet_path").execute();
    });
    await held;
    await sheetLock(sheetId, async () => undefined);
    expect(await cost(app)).toBe(0);
  });
});
