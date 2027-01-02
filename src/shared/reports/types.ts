// What Reportes gets from the backend (CU-16, RF-RE-01, RF-RE-02, RF-RE-04: nominal amounts).
import type { PaymentMethodId } from "../sell/types";

export type ReportPeriod = "day" | "week" | "month" | "year";

export interface PaymentShare {
  method: PaymentMethodId;
  name: string;
  amount: number;
  // How many sales were paid this way.
  count: number;
}

// RF-RE-06: what one person sold: its average is the amount over the count.
export interface SellerSales {
  id: string;
  name: string;
  amount: number;
  count: number;
  profit: number;
}

// unknown: what was sold and nobody knows by whom (on paper, or from before it was kept).
export interface SalesBySeller {
  sellers: SellerSales[];
  unknown: number;
}

// The sales of one stretch of the chart (an hour, a day or a month, by the period).
export interface SalesStretch {
  label: string;
  amount: number;
}

// The numbers of the period chosen (RF-RE-02). The changes against the last period are texts already
// worded by the backend (RF-RE-05).
export interface PeriodReport {
  range: string;
  // What each bar is («Por día»).
  stretchName: string;
  stretches: SalesStretch[];
  // The stretch still running: the ones after it have not come yet.
  current: number;
  sales: number;
  salesCount: number;
  // Sales minus what each product cost (RF-PR-01).
  profit: number;
  fixedCosts: number;
  // What each category of Costos fijos adds up to in the period (RF-RE-03), the ones with costs only.
  fixedCostsByCategory: { category: string; amount: number }[];
  changes: { sales: string; profit: string; fixedCosts: string; result: string };
  payments: PaymentShare[];
  // By invoice type (RF-RE-02 «comprobante»).
  invoiceA: number;
  invoiceB: number;
  // RF-RE-06; null: not more than one sold.
  bySeller: SalesBySeller | null;
  purchases: number;
  paidToSuppliers: number;
  collectedFromCustomers: number;
  topSold: { name: string; amount: number }[];
}

// What does not depend on the period: today's debts, open anomalies and the count's progress.
export interface BusinessToday {
  customersOwe: number;
  owedToSuppliers: number;
  // RF-RE-02 RF-AN-04: only the kinds the person sees; left out when they see none (the box does not show).
  openAnomalies?: number;
  // RF-IN: of what sold in the last 30 days, the part already counted.
  countedShare: number;
  countedProducts: number;
  countedValue: number;
}

// GET /api/reports/now: all but the year, which GET /api/reports/year answers as a PeriodReport (ADR-0039).
export interface ReportsNow {
  periods: Record<Exclude<ReportPeriod, "year">, PeriodReport>;
  today: BusinessToday;
}

// The four periods at once, so changing the period asks nothing.
export interface ReportsData {
  periods: Record<ReportPeriod, PeriodReport>;
  today: BusinessToday;
}
