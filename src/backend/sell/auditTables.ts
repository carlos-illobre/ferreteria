// The table Vender's person changes by hand, for the audit (RF-AU-05, ADR-0050 §1.2 and §2): the sale, also voided
// and loaded from paper in Ventas del día. It is the sale and, when it names one, the customer (personal: §8, so
// without its name).
import { invoiceTypeNames } from "@shared/sell/invoiceTypeNames";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { AuditTable } from "@backend/app/auditTables";
import { saleTarget } from "@shared/sell/saleTarget";

const customerOf = (id: unknown) => (typeof id === "string" ? [{ kind: "customer", id, name: null }] : []);

export const auditTables: Record<string, AuditTable> = {
  sale: {
    key: ["id"],
    names: {
      table: "Venta",
      fields: {
        id: "Venta",
        sold_at: "Hora",
        day: "Día",
        is_paper: "En papel",
        payment_method: "Medio de pago",
        invoice_type: "Tipo de factura",
        customer_id: "Cliente",
        surcharge_e2: "Recargo",
        total_cents: "Total",
        voided_at: "Anulada",
        void_reason: "Motivo de la anulación",
        is_void_money_back: "Se devolvió la plata",
        created_at: "Cargada",
        charged_by: "La cobró",
        loaded_by: "La cargó",
      },
    },
    // S4 UI-18: its codes as the screen says them.
    values: { payment_method: paymentMethodNames, invoice_type: invoiceTypeNames },
    targetsOf: (row) => [
      saleTarget(String(row["id"]), Number(row["total_cents"])),
      ...customerOf(row["customer_id"]),
    ],
    // Free text: that there was a reason; it is read on the sale (S4 SRV-4).
    personal: ["void_reason"],
    notPersonal: [
      "id",
      "sold_at",
      "day",
      "is_paper",
      "payment_method",
      "invoice_type",
      "customer_id",
      "surcharge_e2",
      "total_cents",
      "voided_at",
      "is_void_money_back",
      "created_at",
      "charged_by",
      "loaded_by",
    ],
  },
};
