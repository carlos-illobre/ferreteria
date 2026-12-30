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
  it("RF-US-22: «Mostrador» ve Vender, Productos y Configuración", () => {
    myPermissions.value = new Set(["sell.charge", "products.view"]);
    expect(shown()).toEqual(["sell", "prices:catalog", "settings"]);
  });

  it("RF-US-22: una sección con pestañas muestra solo las que se pueden abrir", () => {
    myPermissions.value = new Set(["count.save", "invoices.manage", "lists.view", "lists.import"]);
    expect(shown()).toEqual(["prices:lists,price-history", "depot:count,invoices", "settings"]);
  });

  it("RF-VP-31: con «Ver las planillas» solo, Listas de precios tiene Planillas y no el Historial", () => {
    myPermissions.value = new Set(["lists.view"]);
    expect(shown()).toEqual(["prices:lists", "settings"]);
  });

  it("RF-US-22: la pestaña General con un permiso suyo o del SuperAdministrador; Roles con uno de los suyos", () => {
    myPermissions.value = new Set(["fixed.giveAdmin", "fixed.editAdmin"]);
    expect(shown()).toEqual(["administration:admin,roles", "settings"]);
    myPermissions.value = new Set(["users.rolesSelf", "feedback.manage"]);
    expect(shown()).toEqual(["administration:admin,feedback", "settings"]);
  });

  it.each([
    ["roles.manage", "roles"],
    ["audit.manage", "audit"],
    ["processes.view", "processes"],
    ["feedback.manage", "feedback"],
  ] as const)(
    "RF-US-22: con «%s» solo, Administración tiene esa pestaña sola y se abre en ella",
    (one, tab) => {
      myPermissions.value = new Set([one]);
      expect(shown()).toEqual([`administration:${tab}`, "settings"]);
      expect(shownMenu().map(firstScreenOf)[0]).toBe(tab);
      expect(["admin", "roles", "audit", "secrets", "processes", "feedback"].filter(opensAt)).toEqual([tab]);
    },
  );

  it("RF-US-22 RF-CF-27: con «secrets.manage» solo, Administración tiene Claves de servicios sola, y Anomalías avisa de las que vencen", () => {
    myPermissions.value = new Set(["secrets.manage"]);
    expect(shown()).toEqual(["anomalies", "administration:secrets", "settings"]);
    expect(["admin", "roles", "audit", "secrets", "processes", "feedback"].filter(opensAt)).toEqual([
      "secrets",
    ]);
  });

  it("RF-RS-45: el contador, con los permisos de sueldos solos, ve en Costos los recibos y nada de los costos fijos", () => {
    myPermissions.value = new Set(["payroll.review"]);
    expect(shown()).toEqual(["costs:payroll", "settings"]);
    expect(shownMenu().map(firstScreenOf)[0]).toBe("payslips");
    expect(["expenses", "payslips", "employees", "business", "pay-scale"].filter(opensAt)).toEqual([
      ...["payslips", "employees", "business", "pay-scale"],
    ]);
  });

  it("RF-RS-45: con «Costos fijos» solo, Costos no muestra Recibos de sueldo ni abre sus pantallas", () => {
    myPermissions.value = new Set(["expenses.manage"]);
    expect(shown()).toEqual(["costs:expenses", "settings"]);
    expect(["payslips", "employees", "business", "pay-scale"].filter(opensAt)).toEqual([]);
  });

  it("RF-AN-04: Anomalías con cualquier permiso que ve un tipo: el SuperAdministrador, sin «Ver anomalías»", () => {
    for (const permission of ["anomalies.view", "anomalies.errors", "anomalies.security"]) {
      myPermissions.value = new Set([permission]);
      expect(shown()).toEqual(["anomalies", "settings"]);
    }
  });

  it("RF-US-23: sin roles queda lo que puede cualquiera: Configuración", () => {
    myPermissions.value = new Set();
    expect(shown()).toEqual(["settings"]);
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
