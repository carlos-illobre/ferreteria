// CU-03, RF-AN-01..03: what each use case stores with the anomaly it opens (anomaly.data), one shape per type. The
// use case that opens it must give this shape (openAnomaly is typed by it) and Anomalías reads it with the same
// schema. Amounts in pesos unless the name says cents; quantities in thousandths (`Milli`).
import * as v from "valibot";
import type { AnomalyType } from "./types";

const id = v.string();
const pesos = v.number();
// What the anomaly shows of a sheet's file (RF-AN-02).
const sheets = v.array(v.object({ name: v.string(), rows: v.number() }));

export const anomalyDataSchemas = {
  negativeStock: v.object({ productId: id, stockMilli: v.number() }),
  sheetWithoutParser: v.object({ sheetId: id, sheets }),
  sheetTwoParsers: v.object({ sheetId: id, sheets, parserIds: v.array(id) }),
  // How the screen said each VAT answer («Con IVA»).
  vatAnswerChanged: v.object({ parserId: id, before: v.string(), now: v.string() }),
  costRise: v.object({ averageChangeE2: v.number() }),
  unreadRows: v.object({ unreadRows: v.number(), rows: v.number() }),
  // The deviation in %, negative below the suggested price.
  manualPrice: v.object({ productId: id, manualPrice: pesos, suggested: pesos, deviation: v.number() }),
  // The cost with VAT (ADR-0039 §2).
  belowCost: v.object({ productId: id, unitPrice: pesos, cost: pesos }),
  priceChangedAtCharge: v.object({ productId: id, chargedPrice: pesos, newPrice: pesos }),
  saleVoided: v.object({ saleId: id, kind: v.picklist(["void", "return"]), reason: v.string() }),
  paperSale: v.object({ saleId: id, day: v.string() }),
  // The methods that were off, added up.
  cashDifference: v.object({ day: v.string(), expectedCents: v.number(), countedCents: v.number() }),
  countDifference: v.object({ productId: id, stockMilli: v.number(), countedMilli: v.number() }),
  lateOrder: v.object({ supplier: v.string(), expectedOn: v.string() }),
  receivingDifference: v.object({
    orderCode: v.string(),
    productId: id,
    ordered: v.number(),
    received: v.number(),
  }),
  // The listed product of the same supplier that looks most like it, and how much (1–100; 0 without one).
  provisionalProduct: v.object({ productId: id, suggestedId: v.nullable(id), similarity: v.number() }),
  // Both per unit, without VAT and net of discount; the number of the invoice, or else of the delivery note.
  invoicePrice: v.object({
    productId: id,
    supplier: v.string(),
    orderCode: v.string(),
    orderPrice: pesos,
    invoiceNumber: v.string(),
    invoicePrice: pesos,
  }),
  readingCorrected: v.object({ receivingId: id }),
  // How many were kept (the examples themselves are read from their table, and go when the provider is chosen).
  aiExamples: v.object({ examples: v.number() }),
} satisfies Record<AnomalyType, v.GenericSchema>;

export type AnomalyData<T extends AnomalyType> = v.InferOutput<(typeof anomalyDataSchemas)[T]>;

// An anomaly's type with its data: what a use case opens.
export type TypedAnomaly = { [T in AnomalyType]: { type: T; data: AnomalyData<T> } }[AnomalyType];
