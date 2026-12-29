// The tables Clientes' person changes by hand, for the audit (RF-AU-05, RF-AU-14, ADR-0050 §1.2, §2 and §8): the
// customer, whose name, description, CUIT and logo are personal (only that they changed, and no name as a target),
// a payment to its account, and what was given back of one (RF-VE-08).
import { invoiceTypeNames } from "@shared/sell/invoiceTypeNames";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { AuditTable } from "@backend/app/auditTables";

const customer = (id: unknown) => [{ kind: "customer", id: String(id), name: null }];

export const auditTables: Record<string, AuditTable> = {
  customer: {
    key: ["id"],
    names: {
      table: "Cliente",
      fields: {
        id: "Cliente",
        name: "Nombre",
        description: "Descripción",
        logo_hash: "Logo",
        invoice_type: "Tipo de factura",
        cuit: "CUIT",
        can_use_account: "Usa cuenta corriente",
        blocked_at: "Bloqueado",
        created_at: "Agregado",
      },
    },
    // S4 UI-18: its codes as the screen says them.
    values: { invoice_type: invoiceTypeNames },
    targetsOf: (row) => customer(row["id"]),
    personal: ["name", "description", "cuit", "logo_hash"],
    notPersonal: ["id", "invoice_type", "can_use_account", "blocked_at", "created_at"],
  },
  account_payment: {
    key: ["id"],
    names: {
      table: "Pago de la cuenta corriente",
      fields: {
        id: "Pago",
        customer_id: "Cliente",
        amount_cents: "Monto",
        payment_method: "Medio de pago",
        created_at: "Cobrado",
        day: "Día",
      },
    },
    // S4 UI-18: its codes as the screen says them.
    values: { payment_method: paymentMethodNames },
    targetsOf: (row) => customer(row["customer_id"]),
    notPersonal: ["id", "customer_id", "amount_cents", "payment_method", "created_at", "day"],
  },
  account_refund: {
    key: ["id"],
    names: {
      table: "Plata devuelta",
      fields: {
        id: "Devolución",
        payment_id: "Pago",
        sale_id: "Venta",
        amount_cents: "Devuelto",
        created_at: "Cargada",
        day: "Día",
      },
    },
    // Its sale is the target.
    targetsOf: () => [],
    notPersonal: ["id", "payment_id", "sale_id", "amount_cents", "created_at", "day"],
  },
};
