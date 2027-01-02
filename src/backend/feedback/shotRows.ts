// RF-EM-01, ADR-0026 §6: the captures of a report as its rows keep them, in order.
import type { Insertable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SendReport } from "@shared/feedback/types";

export const shotRows = (
  reportId: string,
  shots: SendReport["shots"],
): Insertable<Database["feedback_shot"]>[] =>
  shots.map(({ name, file }, position) => ({
    report_id: reportId,
    position,
    name,
    file_hash: file.slice(0, -".webp".length),
  }));
