// CU-16: the store of Reportes: the period shown and the open detail.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import type { ReportsData } from "./api";

// The summary cards that open their detail at the side.
export type StatDetail = "sales" | "profit" | "result";

export interface Reports {
  data: ReportsData;
  period: Signal<ReportPeriod>;
  // The chart card: the sales chart or «El negocio».
  view: Signal<"chart" | "business">;
  detail: Signal<StatDetail | null>;
  report: ReadonlySignal<PeriodReport>;
}

export const createReports = (data: ReportsData): Reports => {
  const period = signal<ReportPeriod>("month");
  return {
    data,
    period,
    view: signal("chart"),
    detail: signal(null),
    report: computed(() => data.periods[period.value]),
  };
};
