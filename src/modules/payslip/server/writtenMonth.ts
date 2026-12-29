// RF-RS-04 RF-RS-13 RF-RS-26: what is written in a receipt, as the sums take it.
import type { AskedMonth, MonthAmounts } from "../shared/settleMonth";
import type { MonthNews } from "../shared/monthTypes";
import type { Corrections } from "../shared/receiptViews";
import type { StoredReceipt } from "./openReceipt";

// One made before vacations were asked says nothing of them.
export const newsIn = (news: string): MonthNews => ({
  vacationDays: 0,
  ...(JSON.parse(news) as Omit<MonthNews, "vacationDays">),
});

const centsOf = (corrections: Corrections): Record<string, number> =>
  Object.fromEntries(Object.entries(corrections).map(([line, { cents }]) => [line, cents]));

export const writtenMonth = ({
  news,
  amounts,
  corrections,
}: Pick<StoredReceipt, "news" | "amounts" | "corrections">): Omit<AskedMonth, "month"> => ({
  news: newsIn(news),
  amounts: JSON.parse(amounts) as MonthAmounts,
  corrections: centsOf(JSON.parse(corrections) as Corrections),
});
