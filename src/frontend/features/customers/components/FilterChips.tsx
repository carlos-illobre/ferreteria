// CU-14 RF-CC-07
import type { JSX } from "preact";
import { Chip } from "@lib/ui/index";
import { customerFilters, filterCustomers } from "../filterCustomers";
import { useCustomers } from "../useCustomers";
import styles from "./FilterChips.module.css";

// All, those who owe and the blocked ones; each chip says how many (the search apart).
export const FilterChips = (): JSX.Element => {
  const customers = useCustomers();
  return (
    <div class={styles.chips}>
      {customerFilters.map(({ value, label }) => (
        <Chip
          key={value}
          isSelected={customers.filter.value === value}
          count={filterCustomers(customers.customers.value, value, "").length}
          onClick={() => customers.pickFilter(value)}
        >
          {label}
        </Chip>
      ))}
    </div>
  );
};
