// CU-15 RF-RE-03 CU-18: Costos fijos against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import { type OnStage, readPhoto } from "@domain/ReceiptUpload/readPhoto";
import type { ReceiptReading } from "@shared/expenses/receiptReadingSchema";
import type { AddCost, ExpensesData, FixedCost } from "@shared/expenses/types";
import type { ReceiptData } from "./costForm";
import { costRows, type ExpensesScreenData } from "./costRows";

export { discardReading } from "@domain/ReceiptUpload/discardReading";

export const getExpensesData = async (): Promise<ExpensesScreenData> =>
  costRows(await http.get<ExpensesData>("/api/expenses/expenses"));

// ADR-0034: the receipt's photo shrunk and read. Not read (no AI chosen, RF-GE-10): every field empty, to type them.
export const readReceipt = async (file: File, onStage: OnStage<never>): Promise<ReceiptData> => {
  const { readingId, document } = await readPhoto<ReceiptReading, never>("/api/expenses/read", file, onStage);
  const read = document ?? { name: null, category: null, amount: null, paidOn: null };
  return { ...read, receiptName: file.name, readingId };
};

export const addCost = (cost: AddCost, key: string): Promise<FixedCost> =>
  http.post("/api/expenses/add", cost, key);

export const confirmCost = (costId: string, key: string): Promise<FixedCost> =>
  http.post("/api/expenses/confirm", { costId }, key);
