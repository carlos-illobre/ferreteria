import type { IconName } from "@lib/ui/index";
import type { FixedCost, RecurringCost } from "@shared/expenses/types";

// docs/ux/maqueta/desktop/expenses: December's costs so far (today is Friday 11/12/2026).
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

// «Con muchos costos»: six more paid, and two more to confirm.
const moreCosts = (
  [
    ["c8", "Servicios", "Gas (Metrogas)", "2026-12-11", 24600, "zap"],
    ["c9", "Otros", "Seguridad e higiene", "2026-12-10", 42000, "shield-check"],
    ["c10", "Impuestos", "Monotributo", "2026-12-09", 61800, "landmark"],
    ["c11", "Otros", "Limpieza del local", "2026-12-11", 35000, "store"],
    ["c12", "Servicios", "Telefonía", "2026-12-10", 18900, "smartphone"],
    ["c13", "Sueldos", "Sueldo de medio aguinaldo", "2026-12-09", 460000, "users"],
  ] satisfies Row[]
).map(toCost);

const recurring: RecurringMock[] = [
  { id: "r1", category: "Servicios", name: "Agua", amount: 21300, icon: "circle-dot" },
  { id: "r2", category: "Otros", name: "Seguro del local", amount: 48000, icon: "shield-check" },
  { id: "r3", category: "Otros", name: "Contador", amount: 95000, icon: "calculator" },
];

const moreRecurring: RecurringMock[] = [
  { id: "r5", category: "Servicios", name: "Hosting de la página", amount: 12500, icon: "wifi" },
  { id: "r6", category: "Otros", name: "Mantenimiento del matafuego", amount: 15800, icon: "shield-check" },
];

// A month just started: the rent is still to confirm too.
const rentToConfirm: RecurringMock = {
  id: "r4",
  category: "Alquiler",
  name: "Alquiler del local",
  amount: 850000,
  icon: "store",
};

export const fixedCosts = {
  costs,
  recurring,
  rentToConfirm,
  moreCosts,
  moreRecurring,
  // The categories of Administración (RF-RE-03, the initial ones).
  categories: ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"],
};
