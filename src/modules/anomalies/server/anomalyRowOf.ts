// One stored anomaly as the module answers it (ADR-0052 §3, §7): its data parsed, and the rows stored before the
// module counted read as happening once, at their creation.
import type { Selectable } from "kysely";
import type { AnomalyRow } from "../shared/types";
import type { AnomalyTables } from "./tables";

export const anomalyRowOf = (row: Selectable<AnomalyTables["anomaly"]>): AnomalyRow => ({
  id: row.id,
  kind: row.type,
  subject: row.subject,
  data: JSON.parse(row.data ?? "null") as unknown,
  originId: row.origin_id,
  userId: row.user_id,
  createdAt: row.created_at,
  day: row.day,
  lastAt: row.last_at ?? row.created_at,
  occurrences: row.occurrences ?? 1,
  closedAt: row.closed_at,
  reviewedAt: row.reviewed_at,
  reviewedBy: row.reviewed_by,
  reviewComment: row.review_comment,
});
