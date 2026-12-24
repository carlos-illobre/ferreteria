// RF-CF-23 (plan C17): a copy of production restored in preproduction arrives without the open anomalies about
// production's copies.
import { expect, it } from "vitest";
import { openAnomaly } from "@backend/app/openAnomaly";
import { broughtFrom, installedAs, prepare } from "./broughtFixtures";
import type { CopyBench } from "./copyFixtures";
import { copyWithPeople, created_at } from "./restoreAccessFixtures";
import { openReady } from "./restoreFixtures";

// Two about the copies, one of them reviewed, and one of the business.
const openThree = async ({ db }: CopyBench): Promise<void> => {
  const about = { subject: "x", originId: null, userId: null, now: new Date(created_at) };
  const cut = { ...about, type: "backupDriveCut", data: {} } as const;
  await openAnomaly(db, { ...cut, key: "abierta" });
  await openAnomaly(db, { ...cut, key: "revisada" });
  const data = { supplier: "Proveedor de prueba", expectedOn: "2026-12-10" };
  await openAnomaly(db, { ...about, type: "lateOrder", key: "pedido", data });
  await db
    .updateTable("anomaly")
    .set({ reviewed_at: created_at, reviewed_by: null, review_comment: "Listo" })
    .where("key", "=", "backupDriveCut:revisada")
    .execute();
};

const keysIn = async (bench: CopyBench): Promise<string[]> => {
  const ready = openReady(bench);
  const rows = await ready.selectFrom("anomaly").select("key").orderBy("key").execute();
  await ready.destroy();
  return rows.map(({ key }) => key);
};

it("RF-CF-23: production's open anomalies about its copies do not arrive; the business's and the reviewed ones do", async () => {
  const live = await installedAs("produccion");
  await openThree(live);
  await copyWithPeople(live);
  const file = await broughtFrom(live);
  const pre = await installedAs("preproduccion");
  expect((await prepare(pre, file)).status).toBe(0);
  expect(await keysIn(pre)).toEqual(["backupDriveCut:revisada", "lateOrder:pedido"]);
  // Production keeps its own: in the database in use, and in one it restores.
  expect((await prepare(live, file)).status).toBe(0);
  expect(await keysIn(live)).toContain("backupDriveCut:abierta");
  expect(await live.db.selectFrom("anomaly").select("id").execute()).toHaveLength(3);
});
