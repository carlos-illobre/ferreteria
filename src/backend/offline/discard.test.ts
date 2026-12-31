// Taking out of the device what it could not read (CU-25, RF-SC-36): only whoever may resolve anomalies, and it stays in Actividad.
import { expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import type { AuditEntrySummary } from "@modules/audit/shared/types";

it("RF-SC-36: Actividad says who took them out, and how many", async () => {
  const app = await testApp();
  const answer = await app.request("/api/offline/discard", postJson({ count: 2, why: "unreadable" }));
  expect([answer.status, await answer.json()]).toEqual([200, { count: 2 }]);
  const [entry] = await entriesOf(app.db);
  expect(entry).toMatchObject({ type: "offline.discarded", counts: { unreadable: 2 } });
  expect(phraseOf(entry as AuditEntrySummary)).toBe(
    "Sacó de la compu ventas guardadas que no se podían leer",
  );
});

it("RF-SC-25: of an account taken away, it says that", async () => {
  const app = await testApp();
  await app.request("/api/offline/discard", postJson({ count: 1, why: "closedAccount" }));
  const [entry] = await entriesOf(app.db);
  expect(entry).toMatchObject({ counts: { closedAccount: 1 } });
  expect(phraseOf(entry as AuditEntrySummary)).toBe(
    "Sacó de la compu ventas guardadas de una cuenta quitada",
  );
});

it("RF-SC-36: without «Resolver anomalías del negocio», nobody", async () => {
  const app = await testApp();
  await holdOnly(app, ["anomalies.view", "sell.charge"]);
  expect((await app.request("/api/offline/discard", postJson({ count: 1, why: "unreadable" }))).status).toBe(
    403,
  );
});

it.each([0, 1.5, -1, 1001])("RNF-30: %d is no number of sales", async (count) => {
  const app = await testApp();
  expect((await app.request("/api/offline/discard", postJson({ count, why: "unreadable" }))).status).toBe(
    400,
  );
});
