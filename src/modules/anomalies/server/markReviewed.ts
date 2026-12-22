// «Marcar revisada» (ADR-0052 §1, §3, RF-AN-02, RF-AN-04): inside the host's transaction, so it commits with what a
// one-tap fix also writes. One the person does not see is 404; one they see but may not review, the host's own
// refusal (viewer.require: 403, or a confirmation first); without a comment, 400. Only an open one changes: 0 rows
// means it was reviewed or closed meanwhile (409). A count kind's next time opens another.
import type { Transaction } from "kysely";
import type { AnomalyViewer } from "../shared/types";
import { AnomalyError } from "./anomalyError";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";
import { visibleAnomaly } from "./visibleAnomaly";

export interface AnomalyReview {
  id: string;
  comment: string;
  viewer: AnomalyViewer;
  now: Date;
}

export const markReviewed = async (
  trx: Transaction<AnomalyTables>,
  setup: AnomalySetup,
  { id, comment, viewer, now }: AnomalyReview,
): Promise<void> => {
  const { kind } = await visibleAnomaly(trx, setup, { id, viewer });
  viewer.require(kind.reviewWith);
  if (!comment.trim())
    throw new AnomalyError(400, "comment_required", "Marking it reviewed needs a comment.");
  const { numUpdatedRows } = await trx
    .updateTable("anomaly")
    .set({
      reviewed_at: now.toISOString(),
      reviewed_by: viewer.userId,
      review_comment: comment,
      open_key: null,
    })
    .where("id", "=", id)
    .where("reviewed_at", "is", null)
    .where("closed_at", "is", null)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n)
    throw new AnomalyError(409, "anomaly_not_open", "The anomaly is no longer open.");
};
