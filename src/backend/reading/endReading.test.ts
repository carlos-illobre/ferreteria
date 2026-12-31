// The end of a reading (RF-GE-07, ADR-0026 §2, ADR-0024): confirmed or discarded, its photo is deleted and its
// small record stays; the same photo read twice is kept while one of its readings waits.
import { postJson } from "@backend/app/postJson";
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { endReading } from "./endReading";
import { hashOf, testReading, webpPhoto, type ReadingApp } from "./testReading";

const readingOf = async (app: ReadingApp, seed: number): Promise<string> =>
  ((await (await app.read(webpPhoto(seed))).json()) as { readingId: string }).readingId;

const discard = (app: ReadingApp, body: unknown): Promise<Response> =>
  app.request("/api/reading/discard", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

// RF-CF-29: what the person did with it.
const endedOf = async (app: ReadingApp, id: string) =>
  (await app.db.selectFrom("ai_attempt").select("ended").where("id", "=", id).executeTakeFirst())?.ended;

const recordOf = (app: ReadingApp, id: string) =>
  app.db
    .selectFrom("ai_reading")
    .select(["file_hash", "is_corrected"])
    .where("id", "=", id)
    .executeTakeFirst();

describe("endReading", () => {
  it("ADR-0047 §3: only whoever may use the screen that read a photo discards it", async () => {
    const app = await testReading();
    const { readingId } = (await (await app.read(webpPhoto(1), { kind: "invoice" })).json()) as {
      readingId: string;
    };
    await holdOnly(app, ["receive.save"]);
    const refused = await discard(app, { readingId });
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: "no_permission", permission: "invoices.manage" });
    expect(app.files()).toHaveLength(1);
    await holdOnly(app, ["invoices.manage"]);
    expect((await discard(app, { readingId })).status).toBe(200);
    expect(app.files()).toEqual([]);
  });

  it("RF-GE-07: discarding a reading that does not exist changes nothing", async () => {
    const app = await testReading();
    const missing = await discard(app, { readingId: "00000000-0000-7000-8000-000000000999" });
    expect(await missing.json()).toEqual({});
  });

  it("RF-GE-07 ADR-0024: confirming deletes the photo and records that the employee corrected the reading", async () => {
    const app = await testReading();
    const readingId = await readingOf(app, 1);
    await endReading(app.db, app.filesDir, { readingId, isCorrected: true });
    expect(app.files()).toEqual([]);
    expect(await recordOf(app, readingId)).toEqual({ file_hash: null, is_corrected: 1 });
    expect(await endedOf(app, readingId)).toBe("corrected");
    const next = await readingOf(app, 2);
    await endReading(app.db, app.filesDir, { readingId: next, isCorrected: false });
    expect(await endedOf(app, next)).toBe("saved");
  });

  it("RF-GE-07: leaving the screen discards the reading: its photo goes, its record stays; again changes nothing", async () => {
    const app = await testReading();
    const readingId = await readingOf(app, 1);
    expect(await (await discard(app, { readingId })).json()).toEqual({});
    expect(app.files()).toEqual([]);
    expect(await recordOf(app, readingId)).toEqual({ file_hash: null, is_corrected: 0 });
    expect(await endedOf(app, readingId)).toBe("discarded");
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
    expect((await app.request("/api/feedback/send", postJson(report))).status).toBe(200);
    await discard(app, { readingId: await readingOf(app, 2) });
    expect(app.files()).toEqual([shot.file]);
  });
});
