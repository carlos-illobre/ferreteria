// The table Procesos changes by hand (ADR-0051 §8, RF-PN-14): a diagram, with its name, description, version, size,
// fingerprint and elements before and after, never its XML. The earlier versions are derived: each save counts the
// ones it removed (auditSummary, versionsRemoved).
import type { AuditTablesFile } from "@backend/app/auditTables";

export const auditTables: AuditTablesFile["auditTables"] = {
  bpmn_diagram: {
    key: ["id"],
    names: {
      table: "Diagrama",
      fields: {
        id: "Diagrama",
        name: "Nombre",
        description: "Descripción",
        version: "Versión",
        xml_bytes: "Tamaño",
        xml_sha256: "Huella del dibujo",
        elements: "Elementos",
      },
    },
    targetsOf: (row) => [{ kind: "diagram", id: String(row["id"]), name: String(row["name"]) }],
    ignore: ["xml", "name_key", "created_at", "updated_at", "updated_by"],
    notPersonal: ["id", "name", "description", "xml_bytes", "xml_sha256", "elements", "version"],
  },
};
