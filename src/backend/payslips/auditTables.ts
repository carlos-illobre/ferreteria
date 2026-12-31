// What Actividad keeps of the tables of Recibos de sueldo (RF-RS-48, ADR-0061 §7): that something changed, and since which month; never an
// amount, a CUIL, a mail nor a name.
import type { AuditTablesFile } from "@backend/app/auditTables";
import { monthName } from "@modules/payslip/shared/monthName";
import type { ReceiptStatus } from "@modules/payslip/shared/receiptSteps";

const written = ["updated_at", "updated_by"];
const monthOf = (month: string): string => `${monthName(month)} de ${month.slice(0, 4)}`;

const statusNames: Record<ReceiptStatus, string> = {
  ...{
    draft: "Borrador",
    review: "Para revisar",
    approved: "Aprobado",
    issued: "Emitido",
    voided: "Anulado",
  },
};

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
  // RF-RS-67: whose, and since when; nothing of the phone's key, not even its id, which would outlive «Desvincular» here and in the copies.
  payslip_phone: {
    key: ["employee_id", "linked_at"],
    names: { table: "Celular de un empleado", fields: { employee_id: "Empleado", linked_at: "Vinculado" } },
    targetsOf: (row) => [{ kind: "employee", id: String(row["employee_id"]), name: null }],
    ignore: ["id", "public_key", "counter", "transports", "linked_by"],
    notPersonal: ["employee_id", "linked_at"],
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
    ignore: ["saved_at", "saved_by", "basis"],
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
  payslip_receipt: {
    key: ["id"],
    names: {
      table: "Recibo de sueldo",
      fields: {
        ...{ id: "Recibo", employee_id: "Empleado", business_id: "Comercio", month: "Mes", kind: "Tipo" },
        ...{ status: "Estado", replaces_id: "Reemplaza a", news: "Qué pasó en el mes" },
        ...{ amounts: "Importes que se escriben", corrections: "Correcciones", worked: "Cálculo" },
        ...{ number: "Número", issued_on: "Fecha de emisión", sheet: "Hoja", logo: "Logo", pdf: "PDF" },
        ...{ signed_on: "Firmado el", void_reason: "Motivo", voided_pdf: "PDF anulado", version: "Versión" },
      },
    },
    values: { status: statusNames, kind: { monthly: "Mensual" } },
    // The number is the receipt's, not the person's.
    targetsOf: (row) => [
      { kind: "employee", id: String(row["employee_id"]), name: null },
      { kind: "payslipMonth", id: String(row["month"]), name: monthOf(String(row["month"])) },
      ...(typeof row["number"] === "number"
        ? [{ kind: "payslipNumber", id: String(row["id"]), name: `N.º ${row["number"]}` }]
        : []),
    ],
    ignore: [...written, "approved_at", "approved_by", "issued_at", "issued_by", "voided_at", "voided_by"],
    personal: [
      ...["news", "amounts", "corrections", "worked", "sheet", "logo", "pdf", "void_reason", "voided_pdf"],
    ],
    notPersonal: [
      ...["id", "employee_id", "business_id", "month", "kind", "status", "replaces_id", "number"],
      ...["issued_on", "signed_on", "version"],
    ],
  },
};
