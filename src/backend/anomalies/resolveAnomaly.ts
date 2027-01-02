// POST /api/anomalies/resolve (CU-03, RF-AN-02): an anomaly marked reviewed, by its suggested way or the other one,
// with the comment or, without one, the way chosen. A one-tap way also does what it says (anomalyWays): keep the
// invoice's price (RF-CO-09), ask for a recount (RF-IN-05), link a provisional product (RF-CO-08) or discard a sheet
// (RF-LP-02). «Marcar revisada» needs the comment. Each asks for its kind's permission to review before anything else
// (reviewableAnomaly, RF-AN-04); marking it, with the anomalies module (ADR-0052 §8).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { markReviewed } from "@modules/anomalies/server/markReviewed";
import { ApiError } from "@modules/request-guard/server/apiError";
import { anomalySetup, viewerOf } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteFile } from "@backend/app/deleteFile";
import { sheetLock } from "@backend/app/sheetLock";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import { anomalyKindsById as kinds } from "@shared/anomalies/anomalyCatalog";
import type { AnomalyResolved, ResolveAnomaly } from "@shared/anomalies/types";
import { anomalyFacts } from "./anomalyFacts";
import { MARK_REVIEWED, parsed } from "./anomalyLook";
import { anomalyLooks, type ShownKind } from "./anomalyLooks";
import { anomalyWay, type Done, type Open } from "./anomalyWays";
import { reviewableAnomaly } from "./reviewableAnomaly";
import { stillStopped } from "./stillStopped";

const openAnomaly = async (c: Context<AppEnv>, id: string): Promise<Open> => {
  const row = await reviewableAnomaly(c, id);
  // The module reads only the catalog's kinds.
  return {
    id: row.id,
    type: row.kind as ShownKind,
    data: row.data,
    subject: row.subject,
    origin_id: row.originId,
  };
};

// The label of the way chosen: what is written when no comment is.
const wayLabel = async (
  db: Kysely<Database>,
  anomaly: Open,
  { way, now }: { way: ResolveAnomaly["way"]; now: Date },
): Promise<string> => {
  const lookup = await anomalyFacts(db, [anomaly.data]);
  const look = anomalyLooks[anomaly.type]({
    ...anomaly,
    originId: anomaly.origin_id,
    closedOn: null,
    now,
    // Only the labels of its ways are read here.
    ...{ who: "", times: 1, on: "", at: now },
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

// A sheet may be being imported at this moment.
const inTurn = ({ type, data }: Open, act: () => Promise<Done>): Promise<Done> => {
  const sheet = type === "sheetWithoutParser" ? parsed(kinds.sheetWithoutParser.data, data) : null;
  return sheet ? sheetLock(sheet.sheetId, act) : act();
};

export const resolveAnomaly = async (c: Context<AppEnv>, body: ResolveAnomaly): Promise<AnomalyResolved> => {
  const { db, filesDir } = c.var;
  const now = c.var.clock();
  const viewer = viewerOf(c);
  const { userId } = viewer;
  const anomaly = await openAnomaly(c, body.id);
  const label = await wayLabel(db, anomaly, { way: body.way, now });
  checkWay(anomaly, { way: body.way, comment: body.comment, label });
  const way = anomalyWay(anomaly, label);
  const act = (): Promise<Done> =>
    db.transaction().execute(async (trx): Promise<Done> => {
      await markReviewed(trx, anomalySetup, { id: anomaly.id, comment: body.comment || label, viewer, now });
      return way?.(trx, { anomaly, userId, now, productId: body.productId, seen: body.seen }) ?? {};
    });
  const done = await inTurn(anomaly, act).catch((error: unknown) => stillStopped(db, anomaly, error));
  // A sale was recorded.
  if (done.doneAt) {
    c.set("actedAt", done.doneAt);
    events.sendAll("saleRecorded", {});
  }
  if (done.version !== undefined) events.sendAll("catalogChanged", { version: done.version });
  if (done.file) await deleteFile(filesDir, done.file);
  return { id: anomaly.id };
};
