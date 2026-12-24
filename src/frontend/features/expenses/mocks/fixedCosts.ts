// CU-15 mocks: December's invented costs.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { FixedCost, RecurringCost } from "@shared/expenses/types";

// December's costs so far (today is Friday 11/12/2026).
type Row = [id: string, category: string, name: string, paidOn: string, amount: number, icon: IconName];
type CostMock = FixedCost & { icon: IconName };
type RecurringMock = RecurringCost & { icon: IconName };

const toCost = ([id, category, name, paidOn, amount, icon]: Row): CostMock => ({
  id,
  category,
  name,
  paidOn,
  amount,
  icon,
  isRecurring: false,
  receiptName: null,
});

const costs = (
  [
    ["c1", "Alquiler", "Alquiler del local", "2026-12-01", 850000, "store"],
    ["c2", "Sueldos", "Sueldo de noviembre", "2026-12-05", 920000, "users"],
    ["c3", "Servicios", "Luz (Edenor)", "2026-12-07", 86400, "zap"],
    ["c4", "Servicios", "Internet", "2026-12-09", 32000, "wifi"],
    ["c5", "Impuestos", "Ingresos brutos", "2026-12-10", 145200, "landmark"],
    ["c6", "Impuestos", "Tasa municipal", "2026-12-10", 38700, "landmark"],
    ["c7", "Otros", "Monitoreo de la alarma", "2026-12-10", 18500, "shield-check"],
  ] satisfies Row[]
).map(toCost);

const recurring: RecurringMock[] = [
  { id: "r1", category: "Servicios", name: "Agua", amount: 21300, icon: "circle-dot" },
  { id: "r2", category: "Otros", name: "Seguro del local", amount: 48000, icon: "shield-check" },
  { id: "r3", category: "Otros", name: "Contador", amount: 95000, icon: "calculator" },
];

export const fixedCosts = {
  costs,
  recurring,
  // The categories of Administración (RF-RE-03, the initial ones).
  categories: ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"],
};
