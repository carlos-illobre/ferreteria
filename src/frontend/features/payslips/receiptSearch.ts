// RF-RS-43 RF-RS-44: the receipts that are looked for, by person, month or business, and the filters by state with how many there are.
import { hasWords } from "@modules/es-ar/shared/hasWords";
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";
import type { ReceiptsData } from "@shared/payslips/types";
import { monthText } from "./monthText";
import { monthWords } from "./monthWords";
import { plainName } from "@shared/payslips/plainName";
import { receiptState, type ReceiptState } from "./receiptState";

type Receipt = ReceiptsData["receipts"][number];
export type StateFilter = ReceiptState | "all";

export interface StateOption {
  value: StateFilter;
  label: string;
  count: number;
  isKept: boolean;
}

const names: readonly (readonly [StateFilter, string])[] = [
  ["all", "Todos"],
  ["draft", "Borradores"],
  ["review", "Para revisar"],
  ["approved", "Aprobados"],
  ["issued", "Falta la firma"],
  ["signed", "Firmados"],
  ["voided", "Anulados"],
];
const isIn = (receipt: Pick<ReceiptRow, "status" | "signedOn">, state: StateFilter): boolean =>
  state === "all" || receiptState(receipt) === state;

export const receiptSearch = (
  receipts: readonly Receipt[],
  { query, state }: { query: string; state: StateFilter },
): { shown: Receipt[]; options: StateOption[] } => {
  const found = receipts.filter(({ employeeName, month, businessName }) =>
    hasWords([plainName(employeeName), monthText(month), monthWords(month), businessName].join(" "), query),
  );
  const options = names.map(([value, label]) => ({
    ...{ value, label, isKept: value === "all" },
    count: found.filter((receipt) => isIn(receipt, value)).length,
  }));
  return { shown: found.filter((receipt) => isIn(receipt, state)), options };
};
