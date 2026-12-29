// RF-US-22 RF-US-24: the menu shows only what the person may open, and follows their permissions.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { shownMenu } from "./shownMenu";

const shown = (): string[] =>
  shownMenu().map(({ id, tabs }) => (tabs ? `${id}:${tabs.map((tab) => tab.id).join(",")}` : id));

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

  it("RF-US-22: Administración con un permiso suyo o del SuperAdministrador; Roles con uno de los suyos", () => {
    myPermissions.value = new Set(["fixed.giveAdmin", "fixed.editAdmin"]);
    expect(shown()).toEqual(["admin", "roles", "settings"]);
    myPermissions.value = new Set(["users.rolesSelf", "feedback.manage"]);
    expect(shown()).toEqual(["admin", "settings", "feedback"]);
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
