// The mock backend (ADR-0046): what api.ts exports, in memory, for mocks mode (pnpm dev, previews, visual and store
// tests).
import { mockDelay } from "@lib/dev/mockDelay";
import { today } from "@domain/mocks/today";
import type { ReadingStage } from "@shared/reading/types";
import type { AddCost, FixedCost } from "@shared/expenses/types";
import type { ReceiptData } from "../costForm";
import type { ExpensesScreenData } from "../costRows";
import { fixedCosts } from "./fixedCosts";

export const getExpensesData = async (): Promise<ExpensesScreenData> => ({
  costs: fixedCosts.costs,
  recurring: fixedCosts.recurring,
  categories: fixedCosts.categories,
  today,
  monthName: "diciembre",
  spend: "ok",
});

// The mock reading: any receipt is November's gas bill, read in a second.
const gasBill = {
  category: "Servicios",
  name: "Gas · factura de noviembre",
  amount: 24600,
  paidOn: today,
};

export const readReceipt = async (
  file: File,
  onStage: (stage: ReadingStage<never>) => void,
): Promise<ReceiptData> => {
  onStage({ stage: "looking" });
  return mockDelay(1100, { ...gasBill, receiptName: file.name, readingId: null });
};

export const discardReading: (readingId: string) => Promise<void> = async () => undefined;

// The mock saves nothing: the screen already shows it.
export const addCost: (cost: AddCost, key: string) => Promise<FixedCost> = async (cost) => ({
  ...{ id: "saved", category: cost.category, name: cost.name, paidOn: cost.paidOn, amount: cost.amount },
  ...{ isRecurring: cost.isRecurring, receiptName: cost.receiptName },
});

export const confirmCost: (costId: string, key: string) => Promise<FixedCost> = async (costId) => ({
  ...{ id: costId, category: "Servicios", name: "Agua", paidOn: today, amount: 21300 },
  ...{ isRecurring: true, receiptName: null },
});
