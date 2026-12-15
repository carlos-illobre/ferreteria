// CU-12 RF-CO-06
import type { JSX } from "preact";
import { StatPill } from "@lib/ui/index";
import { ordersFilters } from "../ordersFilters";
import { useOrders } from "../useOrders";

export interface OrdersFilterPillsProps {
  class?: string | undefined;
}

// Abiertos, Atrasados, Recibidos, Cancelados with how many there are; the empty ones are left out
// (docs/ux/maqueta orders.html FIL).
export const OrdersFilterPills = ({ class: className }: OrdersFilterPillsProps): JSX.Element => {
  const orders = useOrders();
  const rows = orders.rows.value;
  return (
    <div class={className}>
      {ordersFilters.map(({ value, label, tone, matches }) => {
        const count = rows.filter(({ order, isLate }) => matches(order, isLate)).length;
        const isSelected = value === orders.filter.value;
        if (!count && !isSelected) return null;
        return (
          <StatPill
            key={value}
            label={label}
            count={count}
            tone={tone}
            isSelected={isSelected}
            onClick={() => orders.pickFilter(value)}
          />
        );
      })}
    </div>
  );
};
