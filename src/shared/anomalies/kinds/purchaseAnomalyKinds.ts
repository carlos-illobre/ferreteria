// CU-12, CU-13, RF-AN-03: the anomalies of the orders and what arrives (RF-CO-06, RF-CO-07, RF-CO-09), with what
// each stores. Everyone with anomalies.view sees them (ADR-0052 §2); how Anomalías draws them:
// backend/anomalies/purchaseLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { businessKind } from "./businessKind";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";

export const purchaseAnomalyKinds = {
  // CU-12, RF-CO-06: a sent order past its expected day.
  lateOrder: declareKind({
    ...businessKind,
    id: "lateOrder",
    data: v.object({ supplier: v.string(), expectedOn: v.string() }),
    title: "Pedido atrasado",
    text: ({ supplier, expectedOn }) => `${supplier}: llegaba el ${expectedOn}`,
  }),
  // CU-13, RF-CO-07: what arrived differs from the order.
  receivingDifference: declareKind({
    ...businessKind,
    id: "receivingDifference",
    data: v.object({
      orderCode: v.string(),
      productId: v.string(),
      ordered: v.number(),
      received: v.number(),
    }),
    title: "Llegó distinto de lo pedido",
    text: (data) => `${data.orderCode}: se pidieron ${data.ordered}, llegaron ${data.received}`,
  }),
  // CU-13, RF-CO-09: the invoice brings other prices than the order. Both per unit, without VAT and net of
  // discount; the number of the invoice, or else of the delivery note.
  invoicePrice: declareKind({
    ...businessKind,
    id: "invoicePrice",
    data: v.object({
      productId: v.string(),
      supplier: v.string(),
      orderCode: v.string(),
      orderPrice: v.number(),
      invoiceNumber: v.string(),
      invoicePrice: v.number(),
    }),
    title: "La factura trae otro precio",
    text: (data) =>
      `${data.invoiceNumber}: ${formatMoney(data.invoicePrice)}; ${data.orderCode}: ${formatMoney(data.orderPrice)}`,
  }),
  // CU-13: the employee corrected what was read from a photo.
  readingCorrected: declareKind({
    ...businessKind,
    id: "readingCorrected",
    data: v.object({ receivingId: v.string() }),
    title: "Se corrigió lo leído de una foto",
    text: () => "Se corrigió lo que se leyó de la foto de un remito",
  }),
};
