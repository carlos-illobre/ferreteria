// The end of a reading (RF-GE-07, ADR-0026 §2, ADR-0024): confirmed or discarded, its photo is deleted and its
// small record stays; the same photo read twice is kept while one of its readings waits.
import { describe, expect, it } from "vitest";
import { endReading } from "./endReading";
import { hashOf, testReading, webpPhoto, type ReadingApp } from "./testReading";

const readingOf = async (app: ReadingApp, seed: number): Promise<string> =>
  ((await (await app.read(webpPhoto(seed))).json()) as { readingId: string }).readingId;

const discard = (app: ReadingApp, body: unknown): Promise<Response> =>
  app.request("/api/reading/discard", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const recordOf = (app: ReadingApp, id: string) =>
  app.db
    .selectFrom("ai_reading")
    .select(["file_hash", "is_corrected"])
    .where("id", "=", id)
    .executeTakeFirst();

describe("endReading", () => {
  it("RF-GE-07 ADR-0024: confirming deletes the photo and records that the employee corrected the reading", async () => {
    const app = await testReading();
    const readingId = await readingOf(app, 1);
    await endReading(app.db, app.filesDir, { readingId, isCorrected: true });
    expect(app.files()).toEqual([]);
    expect(await recordOf(app, readingId)).toEqual({ file_hash: null, is_corrected: 1 });
  });

  it("RF-GE-07: leaving the screen discards the reading: its photo goes, its record stays; again changes nothing", async () => {
    const app = await testReading();
    const readingId = await readingOf(app, 1);
    expect(await (await discard(app, { readingId })).json()).toEqual({});
    expect(app.files()).toEqual([]);
    expect(await recordOf(app, readingId)).toEqual({ file_hash: null, is_corrected: 0 });
    expect((await discard(app, { readingId })).status).toBe(200);
  });

  it.each([
    ["no reading", {}],
    ["a reading id that is no id", { readingId: "r1" }],
    ["a body that is no JSON", "readingId"],
  ])("RF-GE-07: a discard with %s answers 400", async (_, body) => {
    const app = await testReading();
    const response = await discard(app, body);
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      400,
      "invalid_body",
    ]);
  });

  it("ADR-0026 §2: the same photo read twice is one file, deleted when its last reading ends", async () => {
    const app = await testReading();
    const [first, second] = [await readingOf(app, 1), await readingOf(app, 1)];
    expect(app.files()).toEqual([`${hashOf(webpPhoto(1))}.webp`]);
    await discard(app, { readingId: first });
    expect(app.files()).toHaveLength(1);
    await discard(app, { readingId: second });
    expect(app.files()).toEqual([]);
  });

  it("RNF-01 ADR-0026 §2: a document photo that is also a capture of Sugerencias stays when its reading ends", async () => {
    const app = await testReading();
    const photo = webpPhoto(2);
    const shot = (await (
      await app.request("/api/feedback/shot", {
        method: "POST",
        body: photo,
        headers: { "Content-Type": "image/webp" },
      })
    ).json()) as { file: string };
    const report = {
      kind: "idea",
      message: "Una idea",
      from: "Vender",
      fromPath: "/vender",
      shots: [{ name: "Vender", file: shot.file }],
    };
    expect(
      (await app.request("/api/feedback/send", { method: "POST", body: JSON.stringify(report) })).status,
    ).toBe(200);
    await discard(app, { readingId: await readingOf(app, 2) });
    expect(app.files()).toEqual([shot.file]);
  });
});
