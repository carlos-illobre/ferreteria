// An anomaly whose case had gone away opens again when that is undone (ADR-0052 §3); a reviewed one stays reviewed.
import { expect, it } from "vitest";
import { anomalyTestDb, at, lateReturn, openLate, testSetup, viewer } from "./anomaliesFixtures";
import { closeAnomaly } from "./closeAnomaly";
import { listAnomalies } from "./listAnomalies";
import { reopenAnomaly } from "./reopenAnomaly";

it("CU-03: the one of that key opens again, as it was, and no other", async () => {
  const db = await anomalyTestDb();
  for (const book of ["Dune", "Emma"]) {
    await openLate(db, book, "10:00");
    await closeAnomaly(db, { kind: lateReturn, key: book, now: at("11:00") });
  }
  await reopenAnomaly(db, { kind: lateReturn, key: "Dune" });
  const listed = await listAnomalies(db, testSetup(), viewer("u1", ["loans.view"]));
  expect(Object.fromEntries(listed.map(({ subject, closedAt }) => [subject, closedAt === null]))).toEqual({
    Dune: true,
    Emma: false,
  });
});
