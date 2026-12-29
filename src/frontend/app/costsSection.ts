// CU-15 CU-26: Costos in the menu: Costos fijos and Recibos de sueldo, which has tabs of its own (a second row), each
// with its own permission: whoever has only the salaries' sees nothing of the fixed costs (RF-RS-45).
import type { MenuLeaf, MenuSection } from "@modules/ui-kit/client/frame/types";
import type { MenuOpener } from "./menu";

const payrollTab = (id: string, name: string): MenuLeaf<MenuOpener> => ({
  id,
  name,
  permissions: ["payroll.review"],
});

// The first screens of Recibos de sueldo; the ones opened from them have one as their parent.
export const payrollTabs = [
  payrollTab("payslips", "Recibos"),
  payrollTab("employees", "Empleados"),
  payrollTab("business", "Comercio"),
  payrollTab("pay-scale", "Escala"),
];

export const costsSection: MenuSection<MenuOpener> = {
  id: "costs",
  name: "Costos",
  icon: "calendar-clock",
  key: "F",
  isMore: true,
  tabs: [
    { id: "expenses", name: "Costos fijos", permissions: ["expenses.manage"] },
    { id: "payroll", name: "Recibos de sueldo", tabs: payrollTabs },
  ],
};
