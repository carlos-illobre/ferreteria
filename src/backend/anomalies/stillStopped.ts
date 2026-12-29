// CU-25, RF-SC-16: «Registrar igual» found another reason: nothing was written, the anomaly stays open and shows it with the
// others, so whoever decides sees them all. Any other failure goes on as it is.
import type { Kysely } from "kysely";
import { ForReview } from "@modules/offline-queue/server/forReview";
import { keepReviewOpen } from "@modules/offline-queue/server/keepReviewOpen";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { Open } from "./anomalyWays";

export const stillStopped = async (db: Kysely<Database>, anomaly: Open, error: unknown): Promise<never> => {
  if (!(error instanceof ForReview)) throw error;
  const data = anomaly.data as { reviewId: string };
  const reasons = await keepReviewOpen(db, data.reviewId, error.reasons);
  await db
    .updateTable("anomaly")
    .set({ data: JSON.stringify({ ...data, reasons }) })
    .where("id", "=", anomaly.id)
    .where("reviewed_at", "is", null)
    .execute();
  throw new ApiError(409, "sale_still_stopped", "It cannot be recorded: there is another reason.");
};
