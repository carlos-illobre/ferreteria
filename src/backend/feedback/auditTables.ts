// The table Sugerencias's routes change by hand (ADR-0050 §2, §8; RF-AU-05, RF-AU-14): a report. Its message is free
// text and the title of the screen it came from may be a customer's or a supplier's name, so both are kept only as
// changed (S4 SRV-3).
import type { AuditTablesFile } from "@backend/app/auditTables";

export const auditTables: AuditTablesFile["auditTables"] = {
  feedback_report: {
    key: ["id"],
    names: {
      table: "Sugerencia",
      fields: { id: "Sugerencia", kind: "Tipo", state: "Estado", message: "Mensaje", from_title: "Pantalla" },
    },
    targetsOf: (row) => [{ kind: "feedback", id: String(row["id"]), name: "Sugerencia" }],
    personal: ["message", "from_title"],
    notPersonal: ["id", "kind", "state", "from_path", "user_id", "created_at"],
    ignore: ["from_path", "user_id", "created_at"],
  },
};
