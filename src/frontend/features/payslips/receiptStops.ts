// RF-RS-04 RF-RS-19 RF-RS-62 RF-RS-65: what keeps a receipt from being approved, in words, and what is only worth a look.
import type { FactProblem } from "@modules/payslip/shared/monthTypes";
import type { ReceiptDetail } from "@modules/payslip/shared/receiptViews";
import { datumTexts } from "./datumTexts";

const problemTexts: Partial<Record<FactProblem, string>> = {
  notEmployed: "No trabajó en ese mes.",
  leftBeforeStarting: "La salida es anterior al ingreso.",
  hours: "Las horas por semana no pueden ser esas.",
  absences: "Son más faltas que días trabajados.",
  news: "Lo que pasó en el mes no entra en sus días y sus horas.",
  corrections: "Hay un importe corregido en un renglón que ya no está.",
  amounts: "Hay un importe de una tarea que ya no tiene: hay que sacarlo.",
};

export type StopKind = "data" | "outdated" | "amounts" | "problem" | "net";
export interface Stop {
  kind: StopKind;
  text: string;
}

const lackedData = ({ pending, status }: ReceiptDetail): string => {
  const names = pending.map((id) => datumTexts[id].name).join(", ");
  return status === "review"
    ? "Falta completar datos: todavía no se puede aprobar."
    : `Falta completar: ${names}.`;
};

type Check = (receipt: ReceiptDetail) => boolean;
const checks: readonly (readonly [StopKind, Check, string])[] = [
  [
    "amounts",
    ({ askedAmounts, missing }) => askedAmounts.some((id) => missing.includes(id)),
    "Falta un importe que pone el contador.",
  ],
  ["outdated", ({ isOutdated }) => isOutdated, "Los datos cambiaron después de calcularlo."],
  ["net", ({ net }) => net !== null && net < 0, "Los descuentos son más que lo que cobra."],
];

// The first is the one to solve first.
export const receiptStops = (receipt: ReceiptDetail): Stop[] => [
  ...(receipt.pending.length > 0 ? [{ kind: "data", text: lackedData(receipt) } as const] : []),
  ...receipt.problems.map((id): Stop => ({
    ...{ kind: "problem", text: problemTexts[id] ?? "Algún dato del mes no puede ser cierto." },
  })),
  ...checks.filter(([, isIn]) => isIn(receipt)).map(([kind, , text]): Stop => ({ kind, text })),
];
