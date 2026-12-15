import type { IconName } from "@lib/ui/index";
import type { FixedCost, RecurringCost } from "@shared/expenses/types";

// docs/ux/maqueta/desktop/expenses: December's costs so far (today is Friday 11/12/2026).
type Row = [id: string, category: string, name: string, paidOn: string, amount: number, icon: IconName];

const rows: Row[] = [
  ["c1", "Alquiler", "Alquiler del local", "2026-12-01", 850000, "store"],
  ["c2", "Sueldos", "Sueldo de noviembre", "2026-12-05", 920000, "users"],
  ["c3", "Servicios", "Luz (Edenor)", "2026-12-07", 86400, "zap"],
  ["c4", "Servicios", "Internet", "2026-12-09", 32000, "wifi"],
  ["c5", "Impuestos", "Ingresos brutos", "2026-12-10", 145200, "landmark"],
  ["c6", "Impuestos", "Tasa municipal", "2026-12-10", 38700, "landmark"],
  ["c7", "Otros", "Monitoreo de la alarma", "2026-12-10", 18500, "shield-check"],
];

const costs: (FixedCost & { icon: IconName })[] = rows.map(([id, category, name, paidOn, amount, icon]) => ({
  id,
  category,
  name,
  paidOn,
  amount,
  icon,
  isRecurring: false,
  receiptName: null,
}));

// lib/ui/Icon has no «circle-dot» (the mockup's for water) yet: «circle» is the closest.
const recurring: (RecurringCost & { icon: IconName })[] = [
  { id: "r1", category: "Servicios", name: "Agua", amount: 21300, icon: "circle" },
  { id: "r2", category: "Otros", name: "Seguro del local", amount: 48000, icon: "shield-check" },
  { id: "r3", category: "Otros", name: "Contador", amount: 95000, icon: "calculator" },
];

// A month just started: the rent is still to confirm too.
const rentToConfirm: RecurringCost & { icon: IconName } = {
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
  // The categories of Administración (RF-RE-03, the initial ones).
  categories: ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"],
};
