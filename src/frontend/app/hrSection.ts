// CU-26: RRHH in the menu: the salary receipts, the employees, the business that employs them and the pay scale, each a
// tab, all with «Revisar sueldos» (RF-RS-45). What was paid in salaries is written down in Costos.
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { MenuOpener } from "./menu";

const tab = (id: string, name: string): MenuTab<MenuOpener> => ({
  id,
  name,
  permissions: ["payroll.review"],
});

// The first screens of RRHH; the ones opened from them have one as their parent.
export const hrTabs = [
  tab("payslips", "Recibos"),
  tab("employees", "Empleados"),
  tab("business", "Comercio"),
  tab("pay-scale", "Escala"),
];

export const hrSection: MenuSection<MenuOpener> = {
  id: "hr",
  name: "RRHH",
  icon: "user-check",
  key: "H",
  isMore: true,
  tabs: hrTabs,
};
