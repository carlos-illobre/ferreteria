// CU-10
// RF-VE-12: by payment method, and the voided ones apart.
import { isDigital } from "@shared/sales/cashTotals";
import type { DaySale } from "@shared/sales/types";

export type SaleFilter = "all" | "cash" | "digital" | "account" | "void";

export const saleFilters: { id: SaleFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "cash", label: "Efectivo" },
  { id: "digital", label: "Digitales" },
  { id: "account", label: "A cuenta" },
  { id: "void", label: "Anuladas" },
];

const tests: Record<SaleFilter, (sale: DaySale) => boolean> = {
  all: () => true,
  void: (sale) => Boolean(sale.voidNote),
  cash: (sale) => !sale.voidNote && sale.paymentMethod === "cash",
  digital: (sale) => !sale.voidNote && isDigital(sale.paymentMethod),
  account: (sale) => !sale.voidNote && sale.paymentMethod === "account",
};

export const filterSales = (sales: DaySale[], filter: SaleFilter): DaySale[] => sales.filter(tests[filter]);
