// CU-10 RF-VE-08 (#483): «¿Se devolvió la plata?» of the void window, when it is asked (asksMoneyBack): nothing is chosen beforehand, and
// without an answer it cannot be voided.
import { useState } from "preact/hooks";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { DaySale } from "@shared/sales/types";
import { asksMoneyBack } from "./asksMoneyBack";
import type { ReasonKind } from "./createSales";
import { useSales } from "./useSales";

export interface MoneyAnswer {
  isAsked: boolean;
  // "": nobody answered.
  isMoneyBack: string;
  answer: (value: string) => void;
  problems: FormProblem[];
}

export const moneyAnswerId = "sale-money-back";

export const useMoneyAnswer = (kind: ReasonKind, sale: DaySale, first: string): MoneyAnswer => {
  const sales = useSales();
  const [isMoneyBack, answer] = useState(first);
  const isAsked = asksMoneyBack(kind, sale, sales.day.value.date === sales.data.today);
  const isMissing = isAsked && isMoneyBack === "";
  const problems = isMissing ? [{ id: moneyAnswerId, name: "decir si se devolvió la plata" }] : [];
  return { isAsked, isMoneyBack, answer, problems };
};
