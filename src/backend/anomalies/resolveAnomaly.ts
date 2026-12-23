// POST /api/anomalies/resolve (CU-03, RF-AN-02): an anomaly marked reviewed, by its suggested way or the other one,
// with the comment or, without one, the way chosen. A one-tap way also does what it says (anomalyWays): keep the
// invoice's price (RF-CO-09), ask for a recount (RF-IN-05), link a provisional product (RF-CO-08) or discard a sheet
// (RF-LP-02). «Marcar revisada» needs the comment. Reading and marking it, with the anomalies module (ADR-0052 §8).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { markReviewed } from "@modules/anomalies/server/markReviewed";
import { readAnomaly } from "@modules/anomalies/server/readAnomaly";
import type { AnomalyViewer } from "@modules/anomalies/shared/types";
import { ApiError } from "@modules/request-guard/server/apiError";
import { anomalySetup, viewerOf } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteFile } from "@backend/app/deleteFile";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import type { AnomalyResolved, AnomalyType, ResolveAnomaly } from "@shared/anomalies/types";
import { anomalyFacts } from "./anomalyFacts";
import { MARK_REVIEWED } from "./anomalyLook";
import { anomalyLooks } from "./anomalyLooks";
import { anomalyWays, type Done, type Open } from "./anomalyWays";

// One the person does not see is 404 anomaly_not_found (the anomalies module's readAnomaly).
const openAnomaly = async (
  db: Kysely<Database>,
  request: { id: string; viewer: AnomalyViewer },
): Promise<Open> => {
  const row = await readAnomaly(db, anomalySetup, request);
  // The module reads only the catalog's kinds.
  return {
    id: row.id,
    type: row.kind as AnomalyType,
    data: row.data,
    subject: row.subject,
    origin_id: row.originId,
  };
};

// The label of the way chosen: what is written when no comment is.
const wayLabel = async (db: Kysely<Database>, anomaly: Open, way: ResolveAnomaly["way"]): Promise<string> => {
  const lookup = await anomalyFacts(db, [anomaly.data]);
  const look = anomalyLooks[anomaly.type]({
    ...anomaly,
    originId: anomaly.origin_id,
    closedOn: null,
    ...lookup,
  });
  return way === "main" ? look.fix : look.alt;
};

const checkWay = (
  anomaly: Open,
  { way, comment, label }: { way: string; comment: string; label: string },
): void => {
  if (anomaly.type === "sheetWithoutParser" && way === "main")
    throw new ApiError(400, "ask_parser", "The parser is asked for with /api/anomalies/askParser.");
  if (label === MARK_REVIEWED && !comment)
    throw new ApiError(400, "comment_required", "Marking it reviewed needs a comment.");
};

export const resolveAnomaly = async (c: Context<AppEnv>, body: ResolveAnomaly): Promise<AnomalyResolved> => {
  const { db, filesDir } = c.var;
  const now = c.var.clock();
  const viewer = viewerOf(c);
  const { userId } = viewer;
  const anomaly = await openAnomaly(db, { id: body.id, viewer });
  const label = await wayLabel(db, anomaly, body.way);
  checkWay(anomaly, { way: body.way, comment: body.comment, label });
  const done = await db.transaction().execute(async (trx): Promise<Done> => {
    await markReviewed(trx, anomalySetup, { id: anomaly.id, comment: body.comment || label, viewer, now });
    return anomalyWays[label]?.(trx, { anomaly, userId, now, productId: body.productId }) ?? {};
  });
  if (done.version !== undefined) events.sendAll("catalogChanged", { version: done.version });
  if (done.file) await deleteFile(filesDir, done.file);
  return { id: anomaly.id };
};
