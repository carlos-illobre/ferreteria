// CU-08, CU-11, CU-13, RF-AN-03: the anomalies of the stock (RF-IN-02, RF-IN-05, RF-CO-08), with what each stores:
// quantities in thousandths (`Milli`). Everyone with anomalies.view sees them (ADR-0052 §2); how Anomalías draws
// them: backend/anomalies/stockLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { unitSeenSchema } from "../../sell/unitSeenSchema";
import { businessKind } from "./businessKind";

// RF-VE-18: the unit of its quantities, as the product was sold then; one opened before it was kept, as the list says.
const unit = unitSeenSchema;

export const stockAnomalyKinds = {
  // CU-08, RF-IN-02: a movement leaves a counted product below zero.
  negativeStock: declareKind({
    ...businessKind,
    id: "negativeStock",
    data: v.object({ productId: v.string(), stockMilli: v.number(), unit }),
    title: "Quedó stock en negativo",
    text: ({ stockMilli }) => `Quedan ${stockMilli / 1000}`,
  }),
  // CU-11, RF-IN-05: a counted product counted again with another quantity.
  countDifference: declareKind({
    ...businessKind,
    id: "countDifference",
    data: v.object({ productId: v.string(), stockMilli: v.number(), countedMilli: v.number(), unit }),
    title: "El conteo no coincide",
    text: (data) => `Había ${data.stockMilli / 1000}, se contaron ${data.countedMilli / 1000}`,
  }),
  // CU-13, RF-CO-08: a delivery note line in no list; the listed product of the same supplier that looks most like
  // it, and how much (1–100; 0 without one).
  provisionalProduct: declareKind({
    ...businessKind,
    id: "provisionalProduct",
    data: v.object({ productId: v.string(), suggestedId: v.nullable(v.string()), similarity: v.number() }),
    title: "Producto provisorio para vincular",
    text: ({ similarity }) => `Parecido con el sugerido: ${similarity} %`,
  }),
};
