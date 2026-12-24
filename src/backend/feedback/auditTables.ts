// The table Sugerencias's routes change by hand (ADR-0050 §2, §8; RF-AU-05, RF-AU-14): a report. Its message is free
// text, which may name a customer, so it is kept only as changed, like a customer's description.
import type { ReportKind, ReportState } from "@shared/feedback/types";
import type { AuditTablesFile } from "@backend/app/auditTables";

export const auditTables: AuditTablesFile["auditTables"] = {
  feedback_report: {
    key: ["id"],
    names: {
      table: "Sugerencia",
      fields: { id: "Sugerencia", kind: "Tipo", state: "Estado", message: "Mensaje", from_title: "Pantalla" },
    },
    // S4 UI-18: its codes as the screen says them.
    values: {
      kind: { error: "Error", idea: "Mejora" } satisfies Record<ReportKind, string>,
      state: { open: "Pendiente", done: "Hecho", gone: "Descartado" } satisfies Record<ReportState, string>,
    },
    targetsOf: (row) => [{ kind: "feedback", id: String(row["id"]), name: String(row["from_title"]) }],
    personal: ["message"],
    notPersonal: ["id", "kind", "state", "from_title", "from_path", "user_id", "created_at"],
    ignore: ["from_path", "user_id", "created_at"],
  },
};
