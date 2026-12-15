import { devCase } from "@lib/dev/devCase";
import type { IconName } from "@lib/ui/index";
import type { FixedCost, RecurringCost } from "@shared/expenses/types";
import { fixedCosts } from "./mocks/fixedCosts";

export type CostRow = FixedCost & { icon: IconName };
export type RecurringRow = RecurringCost & { icon: IconName };

export interface ExpensesData {
  costs: CostRow[];
  recurring: RecurringRow[];
  categories: string[];
  // Today (ISO): the default day of the payment, and the latest one allowed.
  today: string;
  monthName: string;
}

// What a receipt says, to fill the form with.
export interface ReceiptData {
  category: string;
  name: string;
  amount: number;
  paidOn: string;
  // The receipt, kept with the cost.
  receiptName: string;
}

// ?case=empty (development only) is the mockup's «Mes recién empezado»: no costs yet, the rent to confirm.
export const getExpensesData = async (): Promise<ExpensesData> => {
  const isEmpty = devCase() === "empty";
  return {
    costs: isEmpty ? [] : fixedCosts.costs,
    recurring: isEmpty ? [...fixedCosts.recurring, fixedCosts.rentToConfirm] : fixedCosts.recurring,
    categories: fixedCosts.categories,
    today: "2026-12-11",
    monthName: "diciembre",
  };
};

// Mock reading until the backend exists: any receipt is November's gas bill, read in a second.
const gasBill = {
  category: "Servicios",
  name: "Gas · factura de noviembre",
  amount: 24600,
  paidOn: "2026-12-11",
};

export const readReceipt = (file: File): Promise<ReceiptData> =>
  new Promise((resolve) => setTimeout(() => resolve({ ...gasBill, receiptName: file.name }), 1100));
