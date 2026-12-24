// CU-03, RF-LP-02: the pending sheet an open «Llegó una planilla que no sabemos leer» is about (anomaly.data.sheetId),
// for whoever may review it (RF-AN-04).
import type { Context } from "hono";
import type { Selectable } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { listAnomalyKinds } from "@shared/anomalies/kinds/listAnomalyKinds";
import { parsed } from "./anomalyLook";
import { reviewableAnomaly } from "./reviewableAnomaly";

const { sheetWithoutParser } = listAnomalyKinds;

const sheetIdOf = async (c: Context<AppEnv>, anomalyId: string): Promise<string> => {
  const anomaly = await reviewableAnomaly(c, anomalyId);
  const isOpenSheet =
    anomaly.kind === sheetWithoutParser.id && anomaly.reviewedAt === null && anomaly.closedAt === null;
  const sheet = isOpenSheet ? parsed(sheetWithoutParser.data, anomaly.data) : null;
  if (!sheet) throw new ApiError(404, "anomaly_not_found", "No open sheet anomaly with this id.");
  return sheet.sheetId;
};

export const pendingSheet = async (
  c: Context<AppEnv>,
  anomalyId: string,
): Promise<Selectable<Database["supplier_sheet"]> & SheetWithFile> => {
  const row = await c.var.db
    .selectFrom("supplier_sheet")
    .selectAll()
    .where("id", "=", await sheetIdOf(c, anomalyId))
    .where("state", "=", "pending")
    .$narrowType<SheetWithFile>()
    .executeTakeFirst();
  if (!row) throw new ApiError(409, "sheet_not_pending", "The sheet was imported or discarded.");
  return row;
};
