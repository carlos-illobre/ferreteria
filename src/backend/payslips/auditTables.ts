// What Actividad keeps of the tables of Recibos de sueldo (RF-RS-48, ADR-0061 §7): that something changed, and since which month; never an
// amount, a CUIL, a mail nor a name.
import type { AuditTablesFile } from "@backend/app/auditTables";

const written = ["updated_at", "updated_by"];

export const auditTables: AuditTablesFile["auditTables"] = {
  payslip_business: {
    key: ["id"],
    names: {
      table: "Comercio",
      fields: {
        ...{ id: "Comercio", legal_name: "Razón social", trade_name: "Nombre de fantasía", tax_id: "CUIT" },
        ...{ address: "Domicilio", logo: "Logo", version: "Versión" },
        payment_place: "Lugar de pago",
        first_month: "Primer mes acá",
      },
    },
    targetsOf: (row) => [{ kind: "payslipBusiness", id: String(row["id"]), name: null }],
    ignore: written,
    personal: ["legal_name", "trade_name", "tax_id", "address", "logo", "payment_place"],
    notPersonal: ["id", "version", "first_month"],
  },
  payslip_employee: {
    key: ["id"],
    names: {
      table: "Empleado",
      fields: {
        ...{ id: "Empleado", business_id: "Comercio", file: "Legajo", name: "Nombre", tax_id: "CUIL" },
        ...{ started_on: "Ingreso", left_on: "Dejó de trabajar", email: "Correo", version: "Versión" },
      },
    },
    targetsOf: (row) => [{ kind: "employee", id: String(row["id"]), name: null }],
    ignore: written,
    // The business as well: its id says nothing to anybody, that it changed does.
    personal: ["business_id", "file", "name", "tax_id", "started_on", "left_on", "email"],
    notPersonal: ["id", "version"],
  },
  payslip_setting: {
    key: ["owner_id", "setting", "version"],
    names: {
      table: "Dato de sueldos",
      fields: {
        ...{ owner_id: "De quién es", setting: "Dato", version: "Versión", content: "Valor" },
        ...{ from_month: "Desde", until_month: "Hasta", source: "Fuente" },
      },
    },
    targetsOf: (row) => [{ kind: "payslipOwner", id: String(row["owner_id"]), name: null }],
    ignore: ["saved_at", "saved_by"],
    personal: ["content", "source"],
    notPersonal: ["owner_id", "setting", "version", "from_month", "until_month"],
  },
  payslip_scale: {
    key: ["version"],
    names: { table: "Escala de sueldos", fields: { version: "Versión", content: "Escala" } },
    targetsOf: (row) => [{ kind: "payslipScale", id: String(row["version"]), name: null }],
    ignore: ["saved_at", "saved_by"],
    personal: ["content"],
    notPersonal: ["version"],
  },
};
