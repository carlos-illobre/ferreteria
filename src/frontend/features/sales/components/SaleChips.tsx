// CU-10 RF-VE-12
import type { JSX } from "preact";
import { ChipGroup } from "@modules/ui-kit/client/ui/index";
import { filterSales, saleFilters } from "../saleFilters";
import { useSales } from "../useSales";

// The filters by payment method with how many sales each has; one without sales is not offered.
export const SaleChips = (): JSX.Element => {
  const { sold, filter } = useSales();
  const options = saleFilters.map(({ id, label }) => ({
    value: id,
    label,
    count: filterSales(sold.value, id).length,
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
