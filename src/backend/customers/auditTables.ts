// The tables Clientes' person changes by hand, for the audit (RF-AU-05, RF-AU-14, ADR-0050 §1.2, §2 and §8): the
// customer, whose name, description, CUIT and logo are personal (only that they changed, and no name as a target),
// and a payment to its account.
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
        invoice_type: "Factura",
        cuit: "CUIT",
        can_use_account: "Usa cuenta corriente",
        blocked_at: "Bloqueado",
        created_at: "Agregado",
      },
    },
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
    targetsOf: (row) => customer(row["customer_id"]),
    notPersonal: ["id", "customer_id", "amount_cents", "payment_method", "created_at", "day"],
  },
};
