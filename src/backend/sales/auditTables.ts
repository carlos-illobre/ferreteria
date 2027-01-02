// The tables Ventas del día y caja's person changes by hand, for the audit (RF-AU-05, ADR-0050 §1.2 and §2): a
// return (its sale is the target, named by its total in the route's summary) and the cash register with what was
// counted at its close, both of the day's register.
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { AuditRow } from "@modules/audit/server/auditSetup";
import type { AuditTarget } from "@modules/audit/shared/types";
import type { AuditTable } from "@backend/app/auditTables";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";

const cashRegisterOf = (row: AuditRow): AuditTarget[] => [
  { kind: "cashRegister", id: String(row["day"]), name: `Caja del ${dayMonth(String(row["day"]))}` },
];

export const auditTables: Record<string, AuditTable> = {
  sale_return: {
    key: ["id"],
    names: {
      table: "Devolución",
      fields: {
        id: "Devolución",
        sale_id: "Venta",
        reason: "Motivo",
        amount_cents: "Devuelto",
        created_at: "Cargada",
        day: "Día",
      },
    },
    targetsOf: () => [],
    // Free text: that there was a reason; it is read on the sale (S4 SRV-4).
    personal: ["reason"],
    notPersonal: ["id", "sale_id", "amount_cents", "created_at", "day"],
  },
  cash_register: {
    key: ["day"],
    names: {
      table: "Caja",
      fields: {
        day: "Día",
        opened_at: "Abierta",
        opened_by: "Abierta por",
        change_cents: "Cambio",
        closed_at: "Cerrada",
        closed_by: "Cerrada por",
        opening_sale_id: "La abrió sola la venta",
        auto_closed_at: "Cerrada sola, sin contar",
        auto_written_at: "Cuándo se cerró sola",
        auto_closing_sale_id: "La cerró sola la venta",
      },
    },
    targetsOf: cashRegisterOf,
    notPersonal: [
      "day",
      "opened_at",
      "opened_by",
      "change_cents",
      "closed_at",
      "closed_by",
      "opening_sale_id",
      "auto_closed_at",
      "auto_written_at",
      "auto_closing_sale_id",
    ],
  },
  cash_count: {
    key: ["day", "payment_method"],
    names: {
      table: "Conteo de la caja",
      fields: {
        day: "Día",
        payment_method: "Medio de pago",
        expected_cents: "Esperado",
        counted_cents: "Contado",
      },
    },
    // S4 UI-18: its codes as the screen says them.
    values: { payment_method: paymentMethodNames },
    targetsOf: cashRegisterOf,
    notPersonal: ["day", "payment_method", "expected_cents", "counted_cents"],
  },
};
