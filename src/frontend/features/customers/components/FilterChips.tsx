// CU-14 RF-CC-07
import type { JSX } from "preact";
import { ChipGroup } from "@modules/ui-kit/client/ui/index";
import { customerFilters, filterCustomers } from "../filterCustomers";
import { useCustomers } from "../useCustomers";

// All, those who owe and the blocked ones; each chip says how many (the search apart).
export const FilterChips = (): JSX.Element => {
  const customers = useCustomers();
  const options = customerFilters.map(({ value, label }) => ({
    value,
    label,
    count: filterCustomers(customers.customers.value, value, "").length,
  }));
  return (
    <ChipGroup
      options={options}
      value={customers.filter.value}
      label="Qué clientes"
      onChange={customers.pickFilter}
    />
  );
};
