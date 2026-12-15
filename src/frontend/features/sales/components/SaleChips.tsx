// CU-10 RF-VE-12
import type { JSX } from "preact";
import { ChipGroup } from "@lib/ui/index";
import { filterSales, saleFilters } from "../saleFilters";
import { useSales } from "../useSales";

// The filters by payment method with how many sales each has; one without sales is not offered
// (sales.html renderChips).
export const SaleChips = (): JSX.Element => {
  const { day, filter } = useSales();
  const options = saleFilters.map(({ id, label }) => ({
    value: id,
    label,
    count: filterSales(day.value.sales, id).length,
    isKept: id === "all",
  }));
  return (
    <ChipGroup
      label="Filtrar las ventas"
      options={options}
      value={filter.value}
      hidesEmpty
      onChange={(id) => (filter.value = id)}
    />
  );
};
