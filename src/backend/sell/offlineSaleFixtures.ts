// Tests only (ADR-0046): a sale made without internet, sent to the real server, and what it leaves (CU-25, ADR-0060 §5).
import type { Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import { withoutDailyTasks } from "@backend/app/cashAloneFixtures";
import { offlineDevice, type OfflineDevice } from "@backend/app/offlineDeviceFixtures";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { DoneAt, QueueAnswer } from "@modules/offline-queue/shared/types";
import { addCustomers, ids, line, sale } from "./sellFixtures";

// 17 097,48 → 18 000 with the seeded rounding.
export const wrenchSale = { ...sale([line(ids.wrench)]), surcharge: 0, total: 18_000, isOffline: true };

export const setUp = async (): Promise<{ app: TestApp; device: OfflineDevice }> => {
  const app = await seededApp();
  await withoutDailyTasks(app);
  await addCustomers(app);
  return { app, device: await offlineDevice(app) };
};

export const doneAt = (time: string, isSure = true): DoneAt => ({ time, isSure, clock: time });

export const sold = ({ db }: TestApp): Promise<Selectable<Database["sale"]>[]> =>
  db.selectFrom("sale").selectAll().execute();

interface Opened {
  type: string;
  subject: string;
  data: unknown;
  occurrences: number | null;
}

export const anomalies = async ({ db }: TestApp): Promise<Opened[]> => {
  // The cash register the sale opened is told apart: cashAlone.test.ts.
  const rows = db
    .selectFrom("anomaly")
    .select(["type", "subject", "data", "occurrences"])
    .where("type", "!=", "cashAutoOpened")
    .orderBy("id");
  return (await rows.execute()).map((row) => ({ ...row, data: JSON.parse(String(row.data)) as unknown }));
};

export const stockOf = async ({ db }: TestApp, id: string): Promise<number> =>
  (await db.selectFrom("product").select("stock_milli").where("id", "=", id).executeTakeFirstOrThrow())
    .stock_milli;

export const sendSale = (device: OfflineDevice, change: object = {}): Promise<QueueAnswer> =>
  device.send(device.seal({ data: { ...wrenchSale, ...change } }));
