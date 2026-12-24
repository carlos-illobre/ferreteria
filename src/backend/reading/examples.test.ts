// The examples for the AI test (RF-GE-10, ADR-0034 §1, ADR-0052 §2): with no provider chosen no photo is read nor
// paid; it is kept with what was confirmed until each kind has its count, the 20th leaves a notice for whoever holds
// params.edit, Administración shows them to check, and choosing the provider deletes them all.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminParts } from "@shared/admin/types";
import { holdOnly } from "@backend/app/permissionFixtures";
import { addKept, answerOf, keptKinds, noProviderChosen, takePhoto } from "./exampleFixtures";
import { monthSpend } from "./monthSpend";
import { onStart } from "./onStart";
import { reader } from "./reader";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

afterEach(() => {
  vi.restoreAllMocks();
  vi.stubEnv("AI_READER", "invented");
});

const adminOf = async (app: ReadingApp): Promise<AdminParts> =>
  (await (await app.request("/api/admin/admin")).json()) as AdminParts;

// The notices of the photos, as Administración shows them.
const examplesNotices = async (app: ReadingApp) =>
  (await adminOf(app)).notices?.filter(({ place }) => place === "aiExamples") ?? [];

const NOTICE = "Ya están las fotos para la prueba de IA: revisá que lo cargado coincida con cada foto.";

describe("no provider chosen", () => {
  it("RF-GE-10: the photo is not read nor paid: it answers no document and waits in the examples' folder", async () => {
    noProviderChosen();
    const app = await testReading();
    const reading = vi.spyOn(reader, "read");
    const answer = (await (await app.read(webpPhoto(1), { kind: "invoice" })).json()) as {
      readingId: string;
    };
    expect(answer).toEqual({ readingId: expect.any(String), document: null, spend: "notChosen" });
    expect(reading).not.toHaveBeenCalled();
    expect(await app.db.selectFrom("ai_reading").selectAll().execute()).toEqual([]);
    expect(await app.db.selectFrom("ai_example").selectAll().execute()).toEqual([
      { id: answer.readingId, kind: "invoice", answer: null, created_at: "2026-12-16T15:00:00.000Z" },
    ]);
    expect(app.files()).toEqual([]);
    expect(app.examples()).toEqual([`${answer.readingId}.webp`]);
    expect(await monthSpend(app.db, new Date())).toBe("notChosen");
  });

  it("RF-GE-10: confirming keeps the example with what was confirmed; discarding drops it", async () => {
    noProviderChosen();
    const app = await testReading();
    const kept = await takePhoto(app, "receipt", 1);
    const discarded = await takePhoto(app, "receipt", 2);
    await app.confirm(kept, answerOf("receipt"));
    await app.request("/api/reading/discard", {
      method: "POST",
      body: JSON.stringify({ readingId: discarded }),
    });
    expect(await app.db.selectFrom("ai_example").select(["id", "answer"]).execute()).toEqual([
      { id: kept, answer: JSON.stringify(answerOf("receipt").answer) },
    ]);
    expect(app.examples()).toEqual([`${kept}.webp`]);
    // RF-GE-07: confirmed again (a retried save), it stays as it was.
    await app.confirm(kept, answerOf("receipt"));
    expect(app.examples()).toEqual([`${kept}.webp`]);
  });

  it("RF-GE-10: a kind with its examples keeps no more: its next photo goes as every photo", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { receipt: 4 });
    const fifth = await takePhoto(app, "receipt");
    await app.confirm(fifth, answerOf("receipt"));
    expect(await keptKinds(app)).toEqual(["receipt", "receipt", "receipt", "receipt"]);
    expect(app.examples()).toEqual([]);
    expect(await app.db.selectFrom("ai_example").select("id").where("id", "=", fifth).execute()).toEqual([]);
  });

  it("RF-GE-10: an answer of another kind than its photo's is not kept", async () => {
    noProviderChosen();
    const app = await testReading();
    const photo = await takePhoto(app, "invoice");
    await app.confirm(photo, answerOf("receipt"));
    expect(await keptKinds(app)).toEqual([]);
    expect(app.examples()).toEqual([]);
  });
});

describe("the 20 examples", () => {
  it("RF-GE-10: the 20th leaves the notice; Administración shows each example to check, by kind", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 2 });
    await app.confirm(await takePhoto(app, "receipt", 1), answerOf("receipt"));
    expect(await examplesNotices(app)).toEqual([]);
    app.setNow("2026-12-16T15:05:00.000Z");
    const last = await takePhoto(app, "receipt", 2);
    await app.confirm(last, answerOf("receipt"));
    expect(await examplesNotices(app)).toEqual([
      { id: expect.any(String), place: "aiExamples", text: NOTICE, when: "Hoy, 12:05" },
    ]);
    const groups = (await adminOf(app)).aiExamples ?? [];
    expect(groups.map(({ name, examples }) => [name, examples.map(({ title }) => title)])).toEqual([
      ["Remitos", [1, 2, 3, 4, 5, 6].map((at) => `Remito ${at}`)],
      ["Facturas", [1, 2, 3, 4, 5, 6].map((at) => `Factura ${at}`)],
      ["Hojas del cuaderno", [1, 2, 3, 4].map((at) => `Hoja del cuaderno ${at}`)],
      ["Comprobantes", [1, 2, 3, 4].map((at) => `Comprobante ${at}`)],
    ]);
    expect(groups.at(-1)?.examples.at(-1)).toMatchObject({ id: last, photo: `/api/reading/example/${last}` });
    // RF-AN-03: they are not an anomaly any more.
    expect(await app.db.selectFrom("anomaly").selectAll().execute()).toEqual([]);
  });

  it("RF-GE-10 ADR-0052 §2: without params.edit, neither the notice nor the photos", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 3 });
    await app.confirm(await takePhoto(app, "receipt"), answerOf("receipt"));
    await holdOnly(app, ["users.manage", "anomalies.view"]);
    const admin = await adminOf(app);
    expect([admin.notices, admin.aiExamples]).toEqual([undefined, undefined]);
  });

  it("RF-GE-10: some kept, Administración shows only the kinds that have any", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { invoice: 2 });
    expect((await adminOf(app)).aiExamples?.map(({ name, examples }) => [name, examples.length])).toEqual([
      ["Facturas", 2],
    ]);
  });

  it("ADR-0052 §2: with the 20 already kept before the notice existed, the start leaves it once", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 4 });
    const start = { db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-17T15:00:00.000Z") };
    await onStart(start);
    await onStart(start);
    expect(await app.db.selectFrom("permission_notice").select("kind").execute()).toEqual([
      { kind: "aiExamples" },
    ]);
  });

  it("ADR-0052 §2: left by the 20th, the start does not leave it again; with fewer, it leaves none", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 3 });
    const start = { db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-17T15:00:00.000Z") };
    await onStart(start);
    expect(await app.db.selectFrom("permission_notice").selectAll().execute()).toEqual([]);
    await app.confirm(await takePhoto(app, "receipt"), answerOf("receipt"));
    await onStart(start);
    expect(await app.db.selectFrom("permission_notice").select("kind").execute()).toEqual([
      { kind: "aiExamples" },
    ]);
  });

  it("RF-GE-10 ADR-0034 §1: choosing the provider deletes the examples, and their section goes", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 3 });
    await app.confirm(await takePhoto(app, "receipt"), answerOf("receipt"));
    const start = { db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-17T15:00:00.000Z") };
    await onStart(start);
    expect(await keptKinds(app)).toHaveLength(20);
    vi.stubEnv("AI_READER", "invented");
    await onStart(start);
    expect(await app.db.selectFrom("ai_example").selectAll().execute()).toEqual([]);
    expect(app.examples()).toEqual([]);
    expect((await adminOf(app)).aiExamples).toBeUndefined();
  });
});
