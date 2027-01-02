// RF-CF-31, RF-CF-13, ADR-0048 §16 (CU-03): the anomalies of the copies say which Google Drive they are about, when it is not the
// first; and one that misses the copies says they are safe in another.
import { expect, it } from "vitest";
import { lookOf } from "./anomaliesFixtures";

const gone = {
  copyKind: "diaria",
  copyAt: "2026-12-08T23:15:00.000Z",
  seenAt: "2026-12-14T02:10:00.000Z",
} as const;
const missed = { startedAt: "2026-12-14T14:00:00.000Z", reason: "driveFull", lastGoodAt: null } as const;

it("RF-CF-31: another Drive cut by Google is named by its number", async () => {
  expect(await lookOf("backupDriveCut", "x", { drive: 2 })).toMatchObject({
    title: "Google desconectó Google Drive 2",
  });
});

it("RF-CF-31: a copy gone from another Drive says from which", async () => {
  const look = await lookOf("backupCopyMissing", "x", { ...gone, drive: 2 });
  expect(look?.detail).toMatchObject({ facts: expect.arrayContaining([["Dónde", "Google Drive 2"]]) });
});

it.each([
  [{ ...missed, drive: 2, lastGoodAt: "2026-12-08T23:15:00.000Z" }, "Google Drive 2", ["2", "08/12, 20:15"]],
  [missed, "Google Drive", ["1", "Ninguna todavía"]],
])("RF-CF-31: one the copies do not get to: %j", async (data, name, facts) => {
  const look = await lookOf("backupDriveMissed", "x", data);
  expect(look).toMatchObject({
    title: `Las copias no llegan a ${name}`,
    what: "Desde la copia de las 11:00 · no hay lugar en Google Drive",
  });
  expect(look?.detail).toMatchObject({
    facts: [
      ["Google Drive", facts[0]],
      ["La última que llegó", facts[1]],
    ],
  });
});

it("RF-AN-03: with data of another shape, its title and no more", async () => {
  expect(await lookOf("backupDriveMissed", "x", {} as never)).toMatchObject({
    title: "Las copias no llegan a un Google Drive",
    what: "x",
  });
});
