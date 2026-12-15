// CU-12 RF-CO-06
import type { JSX } from "preact";
import { ChipGroup } from "@lib/ui/index";
import { ordersFilters, type OrdersFilter } from "../ordersFilters";
import { useOrders } from "../useOrders";

// Abiertos, Atrasados, Recibidos, Cancelados with how many there are; the empty ones are left out
// (docs/ux/maqueta orders.html FIL).
export const OrdersFilterPills = (): JSX.Element => {
  const orders = useOrders();
  const rows = orders.rows.value;
  const options = ordersFilters.map(({ value, label, tone, matches }) => ({
    value,
    label,
    tone,
    count: rows.filter(({ order, isLate }) => matches(order, isLate)).length,
  }));
  return (
    <ChipGroup<OrdersFilter>
      options={options}
      value={orders.filter.value}
      label="Filtrar los pedidos"
      look="stat"
      hidesEmpty
      onChange={orders.pickFilter}
    />
  );
};
