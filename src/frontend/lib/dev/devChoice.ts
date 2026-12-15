import { devCase } from "./devCase";

// ADR-0010: a ?<param>= of the mockup's «Estados» that must be one of `choices` (anything else: null, as
// if it were not there). `aliases` maps the mockup's own names to the app's (?col=done → "received").
// Development only, like devCase. Replaces the readers of ?col= in features/orders/createBoard.ts,
// features/invoices/components/InvoicesBoard.tsx and features/expenses/components/ExpensesBoard.tsx (which
// did not check the value), and of ?view= in the invoices, orders and expenses screens (now in
// lib/ui useStoredView).
export const devChoice = <T extends string>(
  param: string,
  choices: readonly T[],
  aliases: Readonly<Record<string, T>> = {},
): T | null => {
  const asked = devCase(param);
  if (asked === null) return null;
  const named = aliases[asked] ?? asked;
  return choices.find((each) => each === named) ?? null;
};
