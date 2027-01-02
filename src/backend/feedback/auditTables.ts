// The tables Sugerencias's routes change by hand (ADR-0050 §2, §8; RF-AU-05, RF-AU-14): a report, how many times it was
// edited and its comments. What they say is free text and the title of the screen a report came from may be a customer's or
// a supplier's name, so they are kept only as changed (S4 SRV-3).
import type { AuditRow } from "@modules/audit/server/auditSetup";
import type { AuditTarget } from "@modules/audit/shared/types";
import type { ReportKind, ReportState } from "@shared/feedback/types";
import type { AuditTablesFile } from "@backend/app/auditTables";

const reportTarget = (row: AuditRow): AuditTarget[] => [
  { kind: "feedback", id: String(row["report_id"]), name: "Sugerencia" },
];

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
    targetsOf: (row) => [{ kind: "feedback", id: String(row["id"]), name: "Sugerencia" }],
    personal: ["message", "from_title"],
    notPersonal: ["id", "kind", "state", "from_path", "user_id", "created_at"],
    ignore: ["from_path", "user_id", "created_at"],
  },
  feedback_edit: {
    key: ["report_id"],
    names: {
      table: "Edición de la sugerencia",
      fields: { report_id: "Sugerencia", version: "Veces editada" },
    },
    targetsOf: reportTarget,
    personal: ["original_message"],
    notPersonal: ["report_id", "version", "original_kind", "user_id", "edited_at", "turn"],
    ignore: ["original_kind", "original_message", "user_id", "edited_at", "turn"],
  },
  feedback_comment: {
    key: ["id"],
    names: { table: "Comentario de la sugerencia", fields: { id: "Comentario", text: "Texto" } },
    targetsOf: reportTarget,
    personal: ["text"],
    notPersonal: ["id", "report_id", "user_id", "created_at", "edited_at", "turn"],
    ignore: ["report_id", "user_id", "created_at", "edited_at", "turn"],
  },
};
