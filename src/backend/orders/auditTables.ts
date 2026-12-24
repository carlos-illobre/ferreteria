// The tables a person changes by hand from Pedidos (ADR-0050 §2, §3 and §1.2; RF-AU-05, CU-12): an order (its
// discount, expected day and state) and its lines. An order is named as the screens name it («P-0045»); its supplier
// only by id (RF-AU-14). A line's id is new each time a draft is put together: it is no change.
import type { OrderStatus } from "@shared/orders/types";
import type { AuditTable } from "@backend/app/auditTables";
import { orderCode } from "@shared/orders/orderCode";

const orderStatusNames: Record<OrderStatus, string> = {
  draft: "Borrador",
  sent: "Enviado",
  partial: "Recibido parcial",
  received: "Recibido",
  cancelled: "Cancelado",
};

const purchaseOrder: AuditTable = {
  key: ["id"],
  names: {
    table: "Pedido",
    fields: {
      id: "Pedido",
      number: "Número",
      supplier_id: "Proveedor",
      status: "Estado",
      discount_e2: "Descuento",
      created_at: "Creado",
      created_day: "Día en que se empezó",
      sent_day: "Día en que se envió",
      expected_day: "Día en que se espera",
      received_day: "Día en que se recibió",
      cancelled_day: "Día en que se canceló",
      sent_total_cents: "Total enviado",
      sent_line_count: "Renglones enviados",
    },
  },
  // S4 UI-18: the state as Pedidos says it.
  values: { status: orderStatusNames },
  targetsOf: (row) => [
    { kind: "order", id: String(row["id"]), name: orderCode(Number(row["number"])) },
    { kind: "supplier", id: String(row["supplier_id"]), name: null },
  ],
};

const purchaseOrderLine: AuditTable = {
  key: ["id"],
  names: {
    table: "Renglón del pedido",
    fields: {
      id: "Renglón",
      order_id: "Pedido",
      position: "Orden",
      product_id: "Producto",
      list_price_e4: "Precio de lista",
      offer_price_e4: "Precio de oferta",
      quantity_milli: "Cantidad",
      discount_e2: "Descuento",
      received_milli: "Recibido",
    },
  },
  targetsOf: () => [],
  ignore: ["id"],
};

export const auditTables = { purchase_order: purchaseOrder, purchase_order_line: purchaseOrderLine };
