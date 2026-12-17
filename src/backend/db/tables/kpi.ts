// The kpi_* views (ADR-0024 §1, §7): the RNF-20 indicators derived from the business tables, read-only. The
// future indicators screen reads them next to metric_hour.
export interface KpiViews {
  // sales.perDay and sales.linesPerSale (lines ÷ sales).
  kpi_sales_day: { day: string; sales: number; lines: number };
  // activity.byHour, from the sales; the hour in UTC, «2026-12-16T15».
  kpi_sales_hour: { hour: string; sales: number };
  // products.total and suppliers.withList, now.
  kpi_catalog: { products: number; suppliers_with_list: number };
  // photos.perDay, ai.spendMonth (its days' cost) and ai.correctedShare (corrected ÷ readings).
  kpi_ai_day: { day: string; readings: number; cost_usd_e6: number; corrected: number };
}
