// CU-09, CU-10, RF-AN-03: the anomalies of a sale and of the cash (RF-PR-10, RF-PR-13, RF-VE-09), with what each
// stores. Voiding, returning and paper sales are the normal flow, not anomalies (RF-VE-05, RF-VE-08, ADR-0052 §2): amounts in pesos unless the name says cents. Everyone with anomalies.view sees
// them (ADR-0052 §2); how Anomalías draws them: backend/anomalies/saleLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { businessKind } from "./businessKind";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";

export const saleAnomalyKinds = {
  // RF-PR-10: a manual price far from the suggested one; the deviation in %, negative below it.
  manualPrice: declareKind({
    ...businessKind,
    id: "manualPrice",
    data: v.object({
      productId: v.string(),
      manualPrice: v.number(),
      suggested: v.number(),
      deviation: v.number(),
    }),
    title: "Precio manual lejos del sugerido",
    text: (data) => `Cobrado ${formatMoney(data.manualPrice)}, sugerido ${formatMoney(data.suggested)}`,
  }),
  // Sold below cost, or for nothing; the cost, with the usual discount at most, with VAT (ADR-0039 §2).
  belowCost: declareKind({
    ...businessKind,
    id: "belowCost",
    data: v.object({ productId: v.string(), unitPrice: v.number(), cost: v.number() }),
    title: "Venta por debajo del costo",
    text: ({ unitPrice, cost }) => `Cobrado ${formatMoney(unitPrice)}, costo ${formatMoney(cost)}`,
  }),
  // RF-PR-14: the supplier's discount used in a line, far from the usual one; both in %.
  supplierDiscount: declareKind({
    ...businessKind,
    id: "supplierDiscount",
    data: v.object({ productId: v.string(), discount: v.number(), usual: v.number() }),
    title: "Descuento del proveedor lejos del habitual",
    text: ({ discount, usual }) =>
      `Se usó ${formatPercent(discount)}, el habitual es ${formatPercent(usual)}`,
  }),
  // RF-PR-13: a list changed a price in the seconds the charge waits for «Deshacer»; charged at the price shown.
  priceChangedAtCharge: declareKind({
    ...businessKind,
    id: "priceChangedAtCharge",
    data: v.object({ productId: v.string(), chargedPrice: v.number(), newPrice: v.number() }),
    title: "El precio cambió mientras se cobraba",
    text: (data) =>
      `Se cobró ${formatMoney(data.chargedPrice)}, el precio nuevo es ${formatMoney(data.newPrice)}`,
  }),
  // RF-VE-09: the cash close found a difference; the methods that were off, added up.
  cashDifference: declareKind({
    ...businessKind,
    id: "cashDifference",
    data: v.object({ day: v.string(), expectedCents: v.number(), countedCents: v.number() }),
    title: "Diferencia en el cierre de caja",
    text: (data) =>
      `Esperado ${formatMoney(data.expectedCents / 100)}, contado ${formatMoney(data.countedCents / 100)}`,
  }),
};
