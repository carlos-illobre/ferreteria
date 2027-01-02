// CU-04 step 5, RF-LP-07, RF-AN-03: an import is recorded with its counts and only the prices that changed (the
// history) with the VAT rate of the ones whose rate did, compared with the supplier's previous list. A supplier whose prices rose on average more than the
// threshold (param costUp) and a list with too many unread rows (param badRows) open their anomalies.
import type { Transaction } from "kysely";
import type { ParamId } from "@shared/admin/types";
import type { Database } from "@backend/db/schema";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { AppliedList } from "./applyInBulk";
import { dayInName } from "./dayInName";

export interface ImportRecord {
  supplier: { id: string; name: string };
  fileName: string;
  fileHash: string;
  productCount: number;
  unreadRows: number;
  isWithVat: boolean;
  applied: AppliedList;
  params: Record<ParamId, number>;
  userId: string | null;
  now: Date;
}

const chunk = 500;

const countsOf = ({ changes }: AppliedList): Record<"new" | "up" | "down" | "gone", number> => ({
  new: changes.filter(({ beforeE4 }) => beforeE4 === null).length,
  gone: changes.filter(({ nowE4 }) => nowE4 === null).length,
  up: changes.filter(({ beforeE4, nowE4 }) => beforeE4 !== null && nowE4 !== null && nowE4 > beforeE4).length,
  down: changes.filter(({ beforeE4, nowE4 }) => beforeE4 !== null && nowE4 !== null && nowE4 < beforeE4)
    .length,
});

// null on the supplier's first list: there is nothing to compare with.
const averageOf = async (trx: Transaction<Database>, record: ImportRecord): Promise<number | null> => {
  const previous = await trx
    .selectFrom("list_import")
    .select("id")
    .where("supplier_id", "=", record.supplier.id)
    .executeTakeFirst();
  if (!previous) return null;
  const stayed = record.applied.stayedChangesE2;
  return stayed.length ? Math.round(stayed.reduce((sum, each) => sum + each, 0) / stayed.length) : 0;
};

const openAnomalies = async (
  trx: Transaction<Database>,
  record: ImportRecord,
  found: { importId: string; averageE2: number | null },
): Promise<void> => {
  const base = { key: found.importId, subject: record.supplier.name, originId: found.importId };
  const at = { userId: record.userId, now: record.now };
  // costUp is a percent in ten-thousandths; the average, in hundredths.
  if (found.averageE2 !== null && found.averageE2 * 100 > record.params.costUp)
    await openAnomaly(trx, { ...base, ...at, type: "costRise", data: { averageChangeE2: found.averageE2 } });
  const rows = record.productCount + record.unreadRows;
  if (record.unreadRows * 1_000_000 > record.params.badRows * rows)
    await openAnomaly(trx, {
      ...base,
      ...at,
      type: "unreadRows",
      data: { unreadRows: record.unreadRows, rows },
    });
};

const saveChanges = async (trx: Transaction<Database>, id: string, applied: AppliedList): Promise<void> => {
  const changes = applied.changes.map(({ productId, beforeE4, nowE4 }) => ({
    import_id: id,
    product_id: productId,
    before_e4: beforeE4,
    now_e4: nowE4,
  }));
  for (let at = 0; at < changes.length; at += chunk)
    await trx
      .insertInto("list_price_change")
      .values(changes.slice(at, at + chunk))
      .execute();
  const rates = applied.vatRates.map(({ productId, beforeE2, wasGeneral }) => ({
    ...{ import_id: id, product_id: productId, before_e2: beforeE2, was_vat_general: wasGeneral },
  }));
  for (let at = 0; at < rates.length; at += chunk)
    await trx
      .insertInto("vat_rate_change")
      .values(rates.slice(at, at + chunk))
      .execute();
};

// Returns the id of the import.
export const saveImport = async (trx: Transaction<Database>, record: ImportRecord): Promise<string> => {
  const id = newId(record.now);
  const counts = countsOf(record.applied);
  const averageE2 = await averageOf(trx, record);
  await trx
    .insertInto("list_import")
    .values({
      id,
      supplier_id: record.supplier.id,
      file_name: record.fileName,
      imported_at: record.now.toISOString(),
      day: businessDay(record.now),
      product_count: record.productCount,
      new_count: counts.new,
      up_count: counts.up,
      down_count: counts.down,
      gone_count: counts.gone,
      unread_count: record.unreadRows,
      average_change_e2: averageE2,
      is_with_vat: record.isWithVat ? 1 : 0,
      file_hash: record.fileHash,
      list_day: dayInName(record.fileName),
    })
    .execute();
  await saveChanges(trx, id, record.applied);
  await openAnomalies(trx, record, { importId: id, averageE2 });
  return id;
};
