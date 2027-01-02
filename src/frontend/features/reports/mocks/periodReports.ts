// CU-16 mocks: the four periods' reports.
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { PaymentMethodId } from "@shared/sell/types";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";

// Today is Friday 11/12/2026; the day matches Ventas del día (8 sales).
interface Seed {
  range: string;
  stretchName: string;
  labels: string[];
  // Thousands of pesos (millions for the year).
  values: number[];
  current: number;
  sales: number;
  profit: number;
  fixedCosts: number;
  // The same costs as Costos fijos: December's so far, by category.
  fixedCostsByCategory: Record<string, number>;
  paidToSuppliers: number;
  salesCount: number;
  changes: [string, string, string, string];
  payments?: Record<PaymentMethodId, number>;
}

const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => String(index + 1));
const MONTH_VALUES = [610, 720, 580, 690, 840, 0, 980, 1120, 1040, 1294, 299, ...Array<number>(20).fill(30)];

const seeds: Record<ReportPeriod, Seed> = {
  day: {
    range: "Hoy, viernes 11/12",
    stretchName: "Por hora",
    labels: ["9", "10", "11", "12", "13", "15", "16", "17", "18"],
    values: [12, 36, 26, 0, 0, 21, 70, 18, 116],
    current: 8,
    ...{ sales: 299000, profit: 118000, fixedCosts: 145200, paidToSuppliers: 0, salesCount: 8 },
    // Ingresos brutos paid today outweighs the day's profit: a negative result (−$ 27.200, CU-16).
    fixedCostsByCategory: { Impuestos: 145200 },
    changes: [
      "−77 % que ayer a esta hora",
      "−77 % que ayer a esta hora",
      "Sin costos fijos ayer",
      "−105 % que ayer a esta hora",
    ],
    payments: { cash: 46000, mp: 70000, transfer: 21000, debit: 18000, credit: 36000, account: 108000 },
  },
  week: {
    range: "Del 07/12 al 13/12",
    stretchName: "Por día",
    labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
    values: [980, 1120, 1040, 1294, 299, 0, 0],
    current: 4,
    ...{ sales: 4733000, profit: 1874000, fixedCosts: 320800, paidToSuppliers: 0, salesCount: 132 },
    fixedCostsByCategory: { Servicios: 118400, Impuestos: 183900, Otros: 18500 },
    changes: [
      "+12 % que la anterior a esta altura",
      "+10 % que la anterior a esta altura",
      "+3 % que la anterior a esta altura",
      "+11 % que la anterior a esta altura",
    ],
  },
  month: {
    range: "Diciembre",
    stretchName: "Por día",
    labels: MONTH_DAYS,
    values: MONTH_VALUES,
    current: 10,
    ...{ sales: 8173000, profit: 3236000, fixedCosts: 2090800, paidToSuppliers: 1286600, salesCount: 247 },
    fixedCostsByCategory: {
      Alquiler: 850000,
      Sueldos: 920000,
      Servicios: 118400,
      Impuestos: 183900,
      Otros: 18500,
    },
    changes: [
      "+12 % que noviembre a esta altura",
      "+9 % que noviembre a esta altura",
      "+4 % que noviembre a esta altura",
      "+14 % que noviembre a esta altura",
    ],
  },
  year: {
    range: "2026",
    stretchName: "Por mes",
    labels: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
    values: [14.2, 12.8, 15.1, 16.4, 15.9, 14.7, 17.2, 18.1, 17.6, 19.3, 20.4, 8.2],
    current: 11,
    ...{
      sales: 189900000,
      profit: 75200000,
      fixedCosts: 26800000,
      paidToSuppliers: 61400000,
      salesCount: 5381,
    },
    fixedCostsByCategory: {
      Alquiler: 10200000,
      Sueldos: 11040000,
      Servicios: 1560000,
      Impuestos: 2500000,
      Otros: 1500000,
    },
    changes: [
      "+31 % que 2025 a esta altura",
      "+28 % que 2025 a esta altura",
      "+22 % que 2025 a esta altura",
      "+31 % que 2025 a esta altura",
    ],
  },
};

// The usual share of each payment method, when a period gives no exact split.
const SHARE: Record<PaymentMethodId, number> = {
  cash: 0.38,
  mp: 0.22,
  transfer: 0.12,
  debit: 0.1,
  credit: 0.09,
  account: 0.09,
};

const TOP: [string, number][] = [
  ["Cable unipolar 2,5 mm² celeste", 412000],
  ["Silicona acética Fixnova A300 280 ml", 368000],
  ["Cinta aisladora 3M Temflex 1550", 296000],
  ['Tornillo autoperforante 8 x 1/2"', 244000],
  ["Disco de corte Norton 115 x 1 mm", 198000],
  ["Cemento de contacto Fixnova 250 cc", 171000],
  ['Llave ajustable Bulit 6"', 136000],
];
const TOP_SCALE: Record<ReportPeriod, number> = { day: 0.12, week: 0.45, month: 1, year: 11 };

const paymentsOf = (seed: Seed): PeriodReport["payments"] =>
  (Object.keys(SHARE) as PaymentMethodId[]).map((method) => {
    const amount = seed.payments ? seed.payments[method] : Math.round(seed.sales * SHARE[method]);
    const floor = seed.payments ? Number(amount > 0) : 1;
    return {
      method,
      name: paymentMethodNames[method],
      amount,
      count: Math.max(floor, Math.round((seed.salesCount * amount) / seed.sales)),
    };
  });

// RF-RE-06: from the month on, two people sold.
const sellersOf = ({ sales, profit, salesCount }: Seed): PeriodReport["bySeller"] => {
  if (salesCount < 200) return null;
  const part = (id: string, name: string, share: number) => ({
    ...{ id, name, amount: Math.round(sales * share), count: Math.round(salesCount * share) },
    profit: Math.round(profit * share),
  });
  return {
    sellers: [part("u1", "Usuario de prueba", 0.6), part("u2", "Ana Prueba", 0.35)],
    unknown: Math.round(sales * 0.05),
  };
};

const reportOf = (period: ReportPeriod): PeriodReport => {
  const { labels, values, changes, fixedCostsByCategory, ...seed } = seeds[period];
  // What the month's purchases and collections scale with.
  const scale = seed.sales / seeds.month.sales;
  const unit = period === "year" ? 1000000 : 1000;
  return {
    ...seed,
    stretches: labels.map((label, index) => ({ label, amount: (values[index] ?? 0) * unit })),
    fixedCostsByCategory: Object.entries(fixedCostsByCategory).map(([category, amount]) => ({
      category,
      amount,
    })),
    changes: { sales: changes[0], profit: changes[1], fixedCosts: changes[2], result: changes[3] },
    payments: paymentsOf(seeds[period]),
    invoiceA: Math.round(seed.sales * 0.25),
    bySeller: sellersOf(seeds[period]),
    invoiceB: Math.round(seed.sales * 0.75),
    purchases: Math.round(5480000 * scale),
    collectedFromCustomers: Math.round(612000 * scale),
    topSold: TOP.map(([name, amount]) => ({ name, amount: amount * TOP_SCALE[period] })),
  };
};

export const periodReports: Record<ReportPeriod, PeriodReport> = {
  day: reportOf("day"),
  week: reportOf("week"),
  month: reportOf("month"),
  year: reportOf("year"),
};
