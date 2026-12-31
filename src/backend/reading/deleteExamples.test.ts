// RF-GE-10, ADR-0034 §1: the examples stay once a model is chosen, to compare it with others, until whoever checks them
// deletes them: their photos, their answers and their section in Administración.
import { afterEach, expect, it, vi } from "vitest";
import type { AdminParts } from "@shared/admin/types";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { addKept, answerOf, keptKinds, noProviderChosen, takePhoto } from "./exampleFixtures";
import { onStart } from "./onStart";
import { testReading, type ReadingApp } from "./testReading";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

const remove = async (app: ReadingApp): Promise<number> =>
  (await app.request("/api/reading/deleteExamples", { method: "POST", body: "{}" })).status;

it("RF-GE-10 ADR-0034 §1: choosing the model keeps the examples; params.edit deletes them, and their section goes", async () => {
  noProviderChosen();
  const app = await testReading();
  await addKept(app, { deliveryNote: 6, invoice: 6 });
  await app.confirm(await takePhoto(app, "receipt"), answerOf("receipt"));
  const waiting = await takePhoto(app, "receipt", 2);
  vi.stubEnv("AI_READER", "invented");
  await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-17T15:00:00.000Z") });
  expect([(await keptKinds(app)).length, app.examples().length]).toEqual([13, 2]);
  await holdOnly(app, ["invoices.manage"]);
  expect(await remove(app)).toBe(403);
  await holdOnly(app, ["params.edit"]);
  expect(await remove(app)).toBe(200);
  // The one its screen has not confirmed yet stays.
  expect([await keptKinds(app), app.examples()]).toEqual([[], [`${waiting}.webp`]]);
  const admin = (await (await app.request("/api/admin/admin")).json()) as AdminParts;
  expect(admin.aiExamples).toBeUndefined();
});

it("RF-AU-05: deleting them is in the activity; with none left, as not done", async () => {
  const app = await testReading();
  await addKept(app, { receipt: 1 });
  await remove(app);
  await remove(app);
  expect((await entriesOf(app.db)).map((entry) => [phraseOf(entry), entry.outcome])).toEqual([
    ["Borró las fotos de ejemplo de la lectura con IA", "done"],
    ["Borró las fotos de ejemplo de la lectura con IA", "rejected"],
  ]);
});
