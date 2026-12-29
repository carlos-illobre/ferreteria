// RF-RS-04 RF-RS-13 RF-RS-26: what is written in a receipt, as the sums take it.
import type { MonthAmounts } from "../shared/settleMonth";
import type { MonthNews } from "../shared/monthTypes";
import type { Corrections } from "../shared/receiptViews";
import type { WrittenMonth } from "../shared/writtenFor";
import type { StoredReceipt } from "./openReceipt";

// One made before vacations were asked says nothing of them.
export const newsIn = (news: string): MonthNews => ({
  vacationDays: 0,
  ...(JSON.parse(news) as Omit<MonthNews, "vacationDays">),
});

const centsOf = (corrections: Corrections): Record<string, number> =>
  Object.fromEntries(Object.entries(corrections).map(([line, { cents }]) => [line, cents]));

// Stored together: the amounts and what they were written for.
type StoredAmounts = MonthAmounts & { writtenFor?: unknown; taxFor?: unknown };

export const writtenMonth = ({
  news,
  amounts,
  corrections,
}: Pick<StoredReceipt, "news" | "amounts" | "corrections">): Omit<WrittenMonth, "month"> => {
  const { writtenFor = null, taxFor, ...written } = JSON.parse(amounts) as StoredAmounts;
  return {
    ...{ news: newsIn(news), amounts: written, writtenFor, taxFor },
    corrections: centsOf(JSON.parse(corrections) as Corrections),
  };
};
