// The tables a person changes from Planillas (ADR-0050 §2, §3 and §8; RF-AU-05, RF-AU-14, CU-04, RF-LP-03,
// RF-LP-06): the supplier a list declares, made the first time, and the answer to «¿Incluye IVA?» of its format.
// The supplier's name is personal data: only that it changed, and its target without a name.
import type { AuditTable } from "@backend/app/auditTables";

const supplier: AuditTable = {
  key: ["id"],
  names: { table: "Proveedor", fields: { id: "Proveedor", name: "Nombre", created_at: "Creado" } },
  targetsOf: (row) => [{ kind: "supplier", id: String(row["id"]), name: null }],
  personal: ["name"],
  notPersonal: ["id", "created_at"],
};

const parserVat: AuditTable = {
  key: ["parser_id"],
  names: {
    table: "Respuesta de IVA de una lista",
    fields: { parser_id: "Formato de la lista", is_with_vat: "Incluye IVA", answered_at: "Respondido" },
  },
  targetsOf: () => [],
  ignore: ["answered_at"],
  notPersonal: ["parser_id", "is_with_vat"],
};

export const auditTables = { supplier, parser_vat: parserVat };
