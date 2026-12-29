// CU-19 RF-US-16 RF-US-17: what marking or unmarking a permission does to a role.
import { describe, expect, it } from "vitest";
import { buildCatalog } from "@modules/access/shared/buildCatalog";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { permissionMarks } from "./permissionMarks";

const marks = permissionMarks(permissionCatalog);

describe("the permissions of a role", () => {
  it("RF-US-16: marking one marks what it needs", () => {
    expect(marks.mark([], "products.edit").sort()).toEqual(["products.edit", "products.view"]);
    expect(marks.mark(["products.view"], "products.edit").sort()).toEqual(["products.edit", "products.view"]);
  });

  it("RF-US-16: a needed one stays marked, and says who needs it, until that one is unmarked", () => {
    const marked = marks.mark(marks.mark([], "sales.void"), "cash.manage");
    expect(marks.unmark(marked, "sales.view")).toBe(marked);
    expect(marks.neededBy(marked, "sales.view").map(({ name }) => name)).toEqual([
      "Anular y devolver",
      "Caja",
    ]);
    const fewer = marks.unmark(marks.unmark(marked, "sales.void"), "cash.manage");
    expect(marks.neededBy(fewer, "sales.view")).toEqual([]);
    expect(marks.unmark(fewer, "sales.view")).toEqual([]);
  });

  it("ADR-0047 §2: an id the catalogue no longer has is dropped: it would grant nothing", () => {
    expect(marks.mark(["gone.permission"], "sell.charge")).toEqual(["sell.charge"]);
  });

  it("RF-US-17: the SuperAdministrador's permissions are never offered", () => {
    const offered = marks.offered.flatMap((group) => group.permissions.map(({ id }) => id));
    expect(offered).not.toContain("fixed.giveAdmin");
    expect(offered).not.toContain("fixed.editAdmin");
    expect(offered).toContain("roles.manage");
    expect(offered).toHaveLength(30);
    // Recibos de sueldo, until it is on the menu.
    expect(offered).not.toContain("payroll.review");
    expect(marks.offered.map(({ name }) => name)).toEqual([
      "Vender",
      "Productos y ficha",
      "Planillas e Historial",
      "Inventario",
      "Recepción",
      "Pedidos",
      "Facturas",
      "Ventas del día y caja",
      "Clientes",
      "Costos fijos",
      "Reportes",
      "Anomalías",
      "Sugerencias",
      "Administración",
      "Roles",
      "Procesos",
    ]);
    expect(marks.all).toHaveLength(42);
  });

  it("RF-US-17: a screen with only exclusive permissions is not offered", () => {
    const only = permissionMarks(
      buildCatalog([
        { id: "x", group: "Solo del sistema", name: "X", explanation: "", needs: [], exclusive: true },
      ]),
    );
    expect(only.offered).toEqual([]);
  });
});
