// RF-VE-13, RF-VE-09, RF-AN-03: the anomalies of a cash register that moved by itself, with the sale that did it: it opened, for
// somebody to know; and it closed without anybody counting the money, until somebody does. One of each for a day. Amounts in
// pesos. How Anomalías draws them: backend/anomalies/cashLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { businessKind } from "./businessKind";

const caseSchema = v.object({
  // The cash register's.
  day: v.string(),
  sale: v.object({ id: v.string(), at: v.string(), total: v.number() }),
});

export const cashAnomalyKinds = {
  cashAutoOpened: declareKind({
    ...businessKind,
    id: "cashAutoOpened",
    data: v.object({ ...caseSchema.entries, change: v.number() }),
    title: "La caja se abrió sola",
    text: ({ change }) => `Con la primera venta y un cambio de ${formatMoney(change)}`,
  }),
  cashAutoClosed: declareKind({
    ...businessKind,
    id: "cashAutoClosed",
    // What there should have been is read from the cash register: it moves while nobody counts it (backend/app/uncountedCash.ts).
    data: v.object({ ...caseSchema.entries, closedAt: v.string() }),
    title: "La caja se cerró sola, sin contar",
    text: () => "Nadie contó la plata de ese día",
  }),
};
