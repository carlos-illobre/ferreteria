// CU-26: Recibos de sueldo in the menu, with its tabs. Not listed until its last screen, Recibos, is there
// (docs/plan/construccion.md, RS11).
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { MenuOpener } from "./menu";

const tab = (id: string, name: string): MenuTab<MenuOpener> => ({
  id,
  name,
  permissions: ["payroll.review"],
});

export const payrollSection: MenuSection<MenuOpener> = {
  ...{ id: "payroll", name: "Recibos de sueldo", short: "Sueldos", icon: "hand-coins", key: "N" },
  ...{ isMore: true, isUnlisted: true },
  tabs: [tab("employees", "Empleados"), tab("business", "Comercio"), tab("pay-scale", "Escala")],
};
