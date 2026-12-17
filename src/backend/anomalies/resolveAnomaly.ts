// POST /api/anomalies/resolve (CU-03, RF-AN-02): an anomaly marked reviewed, by its suggested way or the other one,
// with the comment or, without one, the way chosen. A one-tap way also does what it says: link a provisional product
// (RF-CO-08) or discard a sheet (RF-LP-02). «Marcar revisada» needs the comment.
import type { Context } from "hono";
import type { Kysely, Transaction } from "kysely";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteFile } from "@backend/app/deleteFile";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import type { AnomalyResolved, AnomalyType, ResolveAnomaly } from "@shared/anomalies/types";
import { anomalyFacts } from "./anomalyFacts";
import { MARK_REVIEWED, parsed } from "./anomalyLook";
import { anomalyLooks } from "./anomalyLooks";
import { discardSheet } from "./discardSheet";
import { linkProvisional } from "./linkProvisional";
import { sheetIdSchema } from "./pendingSheet";
import { LINK, provisionalSchema } from "./stockLooks";

type Open = { id: string; type: AnomalyType; data: unknown; subject: string; origin_id: string | null };

// What the transaction leaves to do after it commits.
interface Done {
  version?: number;
  file?: string | null;
}

const openAnomaly = async (db: Kysely<Database>, id: string): Promise<Open> => {
  const row = await db
    .selectFrom("anomaly")
    .select(["id", "type", "data", "subject", "origin_id"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!row) throw new ApiError(404, "anomaly_not_found", "The anomaly does not exist.");
  return { ...row, data: JSON.parse(row.data ?? "null") as unknown };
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

interface Way {
  anomaly: Open;
  label: string;
  userId: string;
  now: Date;
}

// RF-CO-08: only when it offered the suggested product (its look says «Vincular con el sugerido»).
const link = async (trx: Transaction<Database>, { anomaly, label, userId, now }: Way): Promise<Done> => {
  const provisional = parsed(provisionalSchema, anomaly.data);
  const suggestedId = label === LINK ? provisional?.suggestedId : null;
  if (!provisional || !suggestedId) return {};
  return {
    version: await linkProvisional(trx, { productId: provisional.productId, suggestedId, userId, now }),
  };
};

// Its main way is askParser: here it is always «Descartar la planilla».
const discard = async (trx: Transaction<Database>, { anomaly }: Way): Promise<Done> => {
  const sheet = parsed(sheetIdSchema, anomaly.data);
  return sheet ? { file: await discardSheet(trx, sheet.sheetId) } : {};
};

const ways: Partial<Record<AnomalyType, (trx: Transaction<Database>, way: Way) => Promise<Done>>> = {
  provisionalProduct: link,
  sheetWithoutParser: discard,
};

// A change of state: only an open one; 0 rows = reviewed or closed by itself meanwhile.
const markReviewed = async (
  trx: Transaction<Database>,
  review: { id: string; comment: string; userId: string; now: Date },
): Promise<void> => {
  const { numUpdatedRows } = await trx
    .updateTable("anomaly")
    .set({
      reviewed_at: review.now.toISOString(),
      reviewed_by: review.userId,
      review_comment: review.comment,
    })
    .where("id", "=", review.id)
    .where("reviewed_at", "is", null)
    .where("closed_at", "is", null)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw new ApiError(409, "anomaly_not_open", "The anomaly is no longer open.");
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
  const userId = c.var.session.userId;
  const anomaly = await openAnomaly(db, body.id);
  const label = await wayLabel(db, anomaly, body.way);
  checkWay(anomaly, { way: body.way, comment: body.comment, label });
  const done = await db.transaction().execute(async (trx): Promise<Done> => {
    await markReviewed(trx, { id: anomaly.id, comment: body.comment || label, userId, now });
    return ways[anomaly.type]?.(trx, { anomaly, label, userId, now }) ?? {};
  });
  if (done.version !== undefined) events.sendAll("catalogChanged", { version: done.version });
  if (done.file) await deleteFile(filesDir, done.file);
  return { id: anomaly.id };
};
