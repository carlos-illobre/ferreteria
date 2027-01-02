// RF-US-22 RF-US-24: the menu shows only what the person may open, and follows their permissions.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { firstScreenOf } from "@modules/ui-kit/client/frame/firstScreenOf";
import { canOpen } from "./canOpen";
import { menuEntryOf } from "./menuEntryOf";
import { shownMenu } from "./shownMenu";

const shown = (): string[] =>
  shownMenu().map(({ id, tabs }) => (tabs ? `${id}:${tabs.map((tab) => tab.id).join(",")}` : id));

// The address of a tab opens with what opens the tab.
const opensAt = (id: string): boolean => canOpen(menuEntryOf(id) ?? { permissions: [] });

afterEach(() => (myPermissions.value = null));

describe("shownMenu", () => {
  it("RF-US-22: «Mostrador» ve Productos, Vender, sus Sugerencias y Configuración", () => {
    myPermissions.value = new Set(["sell.charge", "products.view"]);
    expect(shown()).toEqual(["prices:catalog", "sell", "feedback", "settings"]);
  });

  it("RF-US-22: una sección con pestañas muestra solo las que se pueden abrir", () => {
    myPermissions.value = new Set(["count.save", "invoices.manage", "lists.view", "lists.import"]);
    expect(shown()).toEqual(["prices:lists,price-history", "depot:count,invoices", "feedback", "settings"]);
  });

  it("RF-VP-31: con «Ver las planillas» solo, Listas de precios tiene Planillas y no el Historial", () => {
    myPermissions.value = new Set(["lists.view"]);
    expect(shown()).toEqual(["prices:lists", "feedback", "settings"]);
  });

  it("RF-US-22: Usuarios con un permiso suyo o del SuperAdministrador, sin los parámetros; Roles con uno de los suyos", () => {
    myPermissions.value = new Set(["fixed.giveAdmin", "fixed.editAdmin"]);
    expect(shown()).toEqual(["feedback", "administration:users,roles", "settings"]);
    myPermissions.value = new Set(["users.rolesSelf", "feedback.manage"]);
    expect(shown()).toEqual(["feedback", "administration:users", "settings"]);
  });

  const parts = ["anomalies", "admin", "shop-hours", "users", "roles", "audit", "secrets"];

  it.each([
    ["params.business", ["admin", "shop-hours"]],
    ["params.edit", ["admin"]],
    ["users.manage", ["users"]],
    ["users.roles", ["users"]],
    ["users.rolesSelf", ["users"]],
    ["fixed.giveAdmin", ["users"]],
    ["fixed.giveSuperAdmin", ["users"]],
    ["fixed.removeAccount", ["users"]],
    ["roles.manage", ["roles"]],
  ] as const)("RF-US-22: con «%s» solo, Administración tiene %j y no abre ninguna otra", (one, tabs) => {
    myPermissions.value = new Set([one]);
    expect(shown()).toEqual(["feedback", `administration:${tabs.join(",")}`, "settings"]);
    expect(shownMenu().map(firstScreenOf)).toContain(tabs[0]);
    expect(parts.filter(opensAt)).toEqual(tabs);
  });

  // Exclusive ones, always together in the SuperAdministrador: the copies and how long the activity is kept are in
  // Parámetros.
  it.each([
    ["backups.manage", ["anomalies", "admin"]],
    ["audit.manage", ["admin", "audit"]],
  ] as const)("RF-US-22: con «%s», Parámetros se abre, y no el Horario ni Usuarios", (one, tabs) => {
    myPermissions.value = new Set([one]);
    expect(parts.filter(opensAt)).toEqual(tabs);
  });

  it("RF-US-22: con «processes.view» solo, su pantalla está en «Más» y no hay Administración", () => {
    myPermissions.value = new Set(["processes.view"]);
    expect(shown()).toEqual(["processes", "feedback", "settings"]);
    expect([...parts, "processes"].filter(opensAt)).toEqual(["processes"]);
  });

  it("RF-EM-07: Sugerencias la abre cualquiera, con «feedback.manage» o sin ningún permiso", () => {
    for (const mine of [["feedback.manage"], []] as const) {
      myPermissions.value = new Set(mine);
      expect([shown(), opensAt("feedback")]).toEqual([["feedback", "settings"], true]);
    }
  });

  it("RF-US-22 RF-CF-27: con «secrets.manage» solo, Administración tiene Claves de servicios, y Anomalías, que avisa de las que vencen", () => {
    myPermissions.value = new Set(["secrets.manage"]);
    expect(shown()).toEqual(["feedback", "administration:anomalies,secrets", "settings"]);
    expect([...parts, "processes"].filter(opensAt)).toEqual(["anomalies", "secrets"]);
  });

  it("RF-RS-45: el contador, con los permisos de sueldos solos, ve RRHH y nada de los costos fijos", () => {
    myPermissions.value = new Set(["payroll.review"]);
    expect(shown()).toEqual(["hr:payslips,employees,business,pay-scale", "feedback", "settings"]);
    expect(shownMenu().map(firstScreenOf)[0]).toBe("payslips");
    expect(["expenses", "payslips", "employees", "business", "pay-scale"].filter(opensAt)).toEqual([
      ...["payslips", "employees", "business", "pay-scale"],
    ]);
  });

  it("RF-RS-45: con «Costos fijos» solo, no hay RRHH ni se abren sus pantallas", () => {
    myPermissions.value = new Set(["expenses.manage"]);
    expect(shown()).toEqual(["expenses", "feedback", "settings"]);
    expect(["payslips", "employees", "business", "pay-scale"].filter(opensAt)).toEqual([]);
  });

  it.each([...["anomalies.view", "anomalies.errors", "anomalies.security"]])(
    "RF-AN-04: con «%s» solo, Administración tiene Anomalías sola, sin pestañas de más",
    (one) => {
      myPermissions.value = new Set([one]);
      expect(shown()).toEqual(["feedback", "administration:anomalies", "settings"]);
      expect(shownMenu().map(firstScreenOf)).toContain("anomalies");
    },
  );

  it("RF-AN-04 RF-RS-45: quien hace los recibos ve RRHH y, en Administración, solo Anomalías (la de los recibos)", () => {
    myPermissions.value = new Set(["payroll.review", "payroll.manage"]);
    expect(shown()).toEqual([
      ...["hr:payslips,employees,business,pay-scale", "feedback", "administration:anomalies", "settings"],
    ]);
  });

  it("RF-US-23: sin roles queda lo que puede cualquiera: sus Sugerencias y Configuración", () => {
    myPermissions.value = new Set();
    expect(shown()).toEqual(["feedback", "settings"]);
  });

  it("RF-US-24: con todos los permisos, el menú entero (sin lo que todavía no se muestra), con las mismas secciones", async () => {
    const { menu } = await import("./menu");
    const { menuScreens } = await import("./menuScreens");
    const listed = menu.filter(({ isUnlisted }) => !isUnlisted);
    myPermissions.value = new Set(menu.flatMap(menuScreens).flatMap(({ permissions }) => permissions));
    expect(shownMenu()).toEqual(listed);
    myPermissions.value = null;
    expect(shownMenu()).toEqual(listed);
  });
});
