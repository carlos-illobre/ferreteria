// «2026-12-14» → «14/12», as lists and notices say a day of this year. Replaces features/expenses/
// dayMonth.ts, the one inside features/invoices/dueText.ts and features/receive/shortDate.ts(day, false).
export const dayMonth = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
