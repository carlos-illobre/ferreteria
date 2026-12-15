import type { PeriodReport } from "./types";

// RF-RE-02: the profit over the sales, in percent; null without sales.
export const grossMargin = ({ profit, sales }: PeriodReport): number | null =>
  sales ? (profit / sales) * 100 : null;
