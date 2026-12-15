// Whole pesos typed with or without thousands dots: «24.600» → 24600; with no digits → null.
// Replaces features/expenses/useCostForm.ts (pesos), features/customers/components/PayForm.tsx,
// features/invoices/components/invoiceDraft.ts and features/sell/components/ManualPriceDialog.tsx
// (each with its own `|| 0` / `|| null`). Not features/sales/parseAmount.ts: it takes a decimal comma.
export const parseMoney = (text: string): number | null => {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : null;
};
