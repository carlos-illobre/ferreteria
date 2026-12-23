// The table Anomalías's routes change by hand (ADR-0050 §2, §8; RF-AU-05, RF-AU-14): an anomaly marked reviewed.
// What it is about may name a supplier («Lista de …») and the comment is free text, so they are kept only as
// changed, and the anomaly is named by its id, not by its subject.
import type { AuditTablesFile } from "@backend/app/auditTables";

export const auditTables: AuditTablesFile["auditTables"] = {
  anomaly: {
    key: ["id"],
    names: {
      table: "Anomalía",
      fields: {
        id: "Anomalía",
        reviewed_at: "Revisada",
        reviewed_by: "Revisada por",
        review_comment: "Comentario",
      },
    },
    targetsOf: (row) => [{ kind: "anomaly", id: String(row["id"]), name: null }],
    personal: ["subject", "data", "review_comment"],
    notPersonal: [
      ...["id", "type", "key", "origin_id", "user_id", "created_at", "day", "closed_at"],
      ...["reviewed_at", "reviewed_by", "open_key", "occurrences", "last_at"],
    ],
  },
};
