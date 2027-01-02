// The tables a person changes by hand from Pedidos (ADR-0050 §2, §3 and §1.2; RF-AU-05, CU-12): an order (its
// discount, expected day and state) and its lines. An order is named as the screens name it («P-0045»); its supplier
// only by id (RF-AU-14). A draft saved puts its lines together again: a line is its order and product, and only
// what differs counts.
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
      discount_chain: "Descuentos, uno sobre otro",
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
  notPersonal: [
    "id",
    "number",
    "supplier_id",
    "status",
    "discount_e2",
    "discount_chain",
    "created_at",
    "created_day",
    "sent_day",
    "expected_day",
    "received_day",
    "cancelled_day",
    "sent_total_cents",
    "sent_line_count",
  ],
};

const purchaseOrderLine: AuditTable = {
  key: ["order_id", "product_id"],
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
      discount_chain: "Descuentos, uno sobre otro",
      received_milli: "Recibido",
    },
  },
  targetsOf: () => [],
  // The VAT terms follow from the list: nobody changes them here.
  ignore: ["id", "is_list_with_vat", "vat_rate_e2"],
  isReplaced: true,
  notPersonal: [
    "order_id",
    "position",
    "product_id",
    "list_price_e4",
    "offer_price_e4",
    "quantity_milli",
    "discount_e2",
    "discount_chain",
    "received_milli",
  ],
};

export const auditTables = { purchase_order: purchaseOrder, purchase_order_line: purchaseOrderLine };
