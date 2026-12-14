import type { StockFilter } from "./filterProducts";

// The stock filters, as the chips (computer) and the segmented control (phone) say them.
export const stockFilters: { value: StockFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "uncounted", label: "Sin contar" },
  { value: "out", label: "Sin stock" },
];
