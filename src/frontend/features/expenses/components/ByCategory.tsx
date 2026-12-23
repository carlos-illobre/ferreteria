// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { GroupHead, MeterRows } from "@modules/ui-kit/client/ui/index";
import { totalsByCategory } from "@shared/expenses/totalsByCategory";
import { useExpenses } from "../useExpenses";

// What each category adds up to this month, against the biggest one.
export const ByCategory = (): JSX.Element | null => {
  const totals = totalsByCategory(useExpenses().costs.value);
  if (!totals.length) return null;
  const rows = totals.map(([category, total]) => ({
    key: category,
    label: <span>{category}</span>,
    amount: formatMoney(total),
    value: total,
    meterLabel: category,
  }));
  return <MeterRows rows={rows} head={<GroupHead isFlush>Por categoría</GroupHead>} gap="s2" />;
};
