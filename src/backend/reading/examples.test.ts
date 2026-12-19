// The examples for the AI test (RF-GE-10, ADR-0034 §1): with no provider chosen no photo is read nor paid; it is
// kept with what was confirmed until each kind has its count, the 20th opens its anomaly, and choosing the provider
// deletes them all.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AnomaliesData, Anomaly, ShownExample } from "@shared/anomalies/types";
import { addKept, answerOf, keptKinds, noProviderChosen, takePhoto } from "./exampleFixtures";
import { monthSpend } from "./monthSpend";
import { onStart } from "./onStart";
import { reader } from "./reader";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

afterEach(() => {
  vi.restoreAllMocks();
  vi.stubEnv("AI_READER", "invented");
});

const examplesAnomaly = async (app: ReadingApp) =>
  ((await (await app.request("/api/anomalies/anomalies")).json()) as AnomaliesData).anomalies.find(
    ({ title }) => title === "Ya están las fotos para la prueba de IA",
  );

const shownOf = (anomaly: Anomaly | undefined): ShownExample[] =>
  anomaly?.detail?.type === "examples" ? anomaly.detail.examples : [];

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
  it("RF-GE-10: the 20th opens «Ya están las fotos para la prueba de IA», with each example to check", async () => {
    noProviderChosen();
    const app = await testReading();
    await addKept(app, { deliveryNote: 6, invoice: 6, notebook: 4, receipt: 2 });
    await app.confirm(await takePhoto(app, "receipt", 1), answerOf("receipt"));
    expect(await examplesAnomaly(app)).toBeUndefined();
    app.setNow("2026-12-16T15:05:00.000Z");
    const last = await takePhoto(app, "receipt", 2);
    await app.confirm(last, answerOf("receipt"));
    const anomaly = await examplesAnomaly(app);
    expect(anomaly).toMatchObject({
      kind: "photos",
      what: "6 remitos, 6 facturas, 4 hojas del cuaderno y 4 comprobantes",
      who: "Ferrebress",
      fix: "Marcar revisada",
      alt: "",
      review: null,
    });
    const shown = shownOf(anomaly);
    expect(shown.map(({ title }) => title)).toEqual([
      ...[1, 2, 3, 4, 5, 6].map((at) => `Remito ${at}`),
      ...[1, 2, 3, 4, 5, 6].map((at) => `Factura ${at}`),
      ...[1, 2, 3, 4].map((at) => `Hoja del cuaderno ${at}`),
      ...[1, 2, 3, 4].map((at) => `Comprobante ${at}`),
    ]);
    expect(shown.at(-1)).toMatchObject({ id: last, photo: `/api/reading/example/${last}` });
  });

  it("RF-GE-10 ADR-0034 §1: choosing the provider deletes the examples and closes the anomaly", async () => {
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
    expect(await examplesAnomaly(app)).toMatchObject({
      what: "Ya se eligió la IA: las fotos se borraron",
      detail: null,
      review: { label: "Se cerró sola" },
    });
  });
});
