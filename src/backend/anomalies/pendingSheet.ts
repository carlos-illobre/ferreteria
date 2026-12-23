// CU-03, RF-LP-02: the pending sheet an open «Llegó una planilla que no sabemos leer» is about (anomaly.data.sheetId).
import type { Kysely, Selectable } from "kysely";
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { listAnomalyKinds } from "@shared/anomalies/kinds/listAnomalyKinds";

const sheetIdOf = async (db: Kysely<Database>, anomalyId: string): Promise<string> => {
  const anomaly = await db
    .selectFrom("anomaly")
    .select("data")
    .where("id", "=", anomalyId)
    .where("type", "=", "sheetWithoutParser")
    .where("reviewed_at", "is", null)
    .where("closed_at", "is", null)
    .executeTakeFirst();
  const sheet = anomaly?.data
    ? v.safeParse(listAnomalyKinds.sheetWithoutParser.data, JSON.parse(anomaly.data))
    : null;
  if (!sheet?.success) throw new ApiError(404, "anomaly_not_found", "No open sheet anomaly with this id.");
  return sheet.output.sheetId;
};

export const pendingSheet = async (
  db: Kysely<Database>,
  anomalyId: string,
): Promise<Selectable<Database["supplier_sheet"]> & SheetWithFile> => {
  const row = await db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("id", "=", await sheetIdOf(db, anomalyId))
    .where("state", "=", "pending")
    .$narrowType<SheetWithFile>()
    .executeTakeFirst();
  if (!row) throw new ApiError(409, "sheet_not_pending", "The sheet was imported or discarded.");
  return row;
};
