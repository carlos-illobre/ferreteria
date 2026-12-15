// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Chip } from "@lib/ui/index";
import { filterSales, saleFilters } from "../saleFilters";
import { useSales } from "../useSales";
import styles from "./SalesTools.module.css";

// The filters by payment method with how many sales each has; one without sales is not offered
// (sales.html renderChips).
export const SaleChips = ({ class: className = "" }: { class?: string | undefined }): JSX.Element => {
  const { day, filter } = useSales();
  return (
    <div class={`${styles.chips} ${className}`}>
      {saleFilters.map(({ id, label }) => {
        const count = filterSales(day.value.sales, id).length;
        if (!count && id !== "all" && id !== filter.value) return null;
        return (
          <Chip key={id} isSelected={filter.value === id} count={count} onClick={() => (filter.value = id)}>
            {label}
          </Chip>
        );
      })}
    </div>
  );
};
