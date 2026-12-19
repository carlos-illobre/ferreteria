// CU-19 RF-US-16 RF-US-17: what marking or unmarking a permission does to a role.
import { describe, expect, it } from "vitest";
import { permissionGroups } from "./mocks/permissionGroups";
import { permissionMarks } from "./permissionMarks";

const marks = permissionMarks(permissionGroups);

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

  it("ADR-0047 §2: an id the catalog does not have brings nothing with it", () => {
    expect(marks.mark([], "gone.permission")).toEqual(["gone.permission"]);
  });

  it("RF-US-17: the SuperAdministrador's permissions are never offered", () => {
    const offered = marks.offered.flatMap((group) => group.permissions.map(({ id }) => id));
    expect(offered).not.toContain("fixed.giveAdmin");
    expect(offered).not.toContain("fixed.editAdmin");
    expect(offered).toContain("roles.manage");
    expect(offered).toHaveLength(25);
  });

  it("RF-US-17: a screen with only exclusive permissions is not offered", () => {
    const only = permissionMarks([
      {
        name: "Solo del sistema",
        permissions: [{ id: "x", name: "X", desc: "", needs: [], isExclusive: true }],
      },
    ]);
    expect(only.offered).toEqual([]);
  });
});
