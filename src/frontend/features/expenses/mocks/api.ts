// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import { today } from "@domain/mocks/today";
import type { IconName } from "@lib/ui/index";
import type { FixedCost, RecurringCost } from "@shared/expenses/types";
import { fixedCosts } from "./fixedCosts";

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
  // The name of the receipt read; its photo is deleted once the cost is confirmed (ADR-0026 §2).
  receiptName: string;
}

export const getExpensesData = async (): Promise<ExpensesData> => ({
  costs: fixedCosts.costs,
  recurring: fixedCosts.recurring,
  categories: fixedCosts.categories,
  today,
  monthName: "diciembre",
});

// Mock reading until the backend exists: any receipt is November's gas bill, read in a second.
const gasBill = {
  category: "Servicios",
  name: "Gas · factura de noviembre",
  amount: 24600,
  paidOn: today,
};

export const readReceipt = async (file: File): Promise<ReceiptData> =>
  mockDelay(1100, { ...gasBill, receiptName: file.name });
