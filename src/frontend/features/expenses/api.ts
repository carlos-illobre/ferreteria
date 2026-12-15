import { devCase } from "@lib/dev/devCase";
import { mockDelay } from "@lib/dev/mockDelay";
import { today } from "@domain/mocks/today";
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

const byCase = (): Pick<ExpensesData, "costs" | "recurring"> => {
  const { costs, recurring, rentToConfirm, moreCosts, moreRecurring } = fixedCosts;
  if (devCase() === "empty") return { costs: [], recurring: [...recurring, rentToConfirm] };
  if (devCase() === "many")
    return { costs: [...costs, ...moreCosts], recurring: [...recurring, ...moreRecurring] };
  return { costs, recurring };
};

// ?case= (development only) picks the mockup's «Caso»: «Mes recién empezado» (empty: no costs yet, the
// rent to confirm too) or «Con muchos costos» (many).
export const getExpensesData = async (): Promise<ExpensesData> => ({
  ...byCase(),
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
