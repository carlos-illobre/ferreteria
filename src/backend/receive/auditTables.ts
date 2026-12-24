// The tables a person fills by hand from Recepción (ADR-0050 §2, §3 and §1.2; RF-AU-05, CU-13): the delivery note
// confirmed and its lines, each with what was read next to what was confirmed (RF-AN-03). Its supplier is named
// only by id (RF-AU-14); the stock and the order it moves on are the system's.
import type { AuditTable } from "@backend/app/auditTables";

const receiving: AuditTable = {
  key: ["id"],
  names: {
    table: "Recepción",
    fields: {
      id: "Recepción",
      supplier_id: "Proveedor",
      order_id: "Pedido",
      number: "Número del remito",
      note_day: "Fecha del remito",
      created_at: "Creada",
      day: "Día",
    },
  },
  targetsOf: (row) => [{ kind: "supplier", id: String(row["supplier_id"]), name: null }],
  notPersonal: ["id", "supplier_id", "order_id", "number", "note_day", "created_at", "day"],
};

const receivingLine: AuditTable = {
  key: ["id"],
  names: {
    table: "Renglón recibido",
    fields: {
      id: "Renglón",
      receiving_id: "Recepción",
      position: "Orden",
      product_id: "Producto",
      read_text: "Lo leído",
      quantity_milli: "Cantidad",
      units_per_pack: "Unidades por bulto",
      unit_price_e4: "Precio unitario",
    },
  },
  targetsOf: () => [],
  ignore: ["id"],
  // What the supplier's paper says, as it was read (S4 SRV-4).
  personal: ["read_text"],
  notPersonal: [
    "receiving_id",
    "position",
    "product_id",
    "quantity_milli",
    "units_per_pack",
    "unit_price_e4",
  ],
};

export const auditTables = { receiving, receiving_line: receivingLine };
