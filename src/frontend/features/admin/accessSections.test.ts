// CU-19 RF-US-38: what «Qué puede hacer» lists: every permission once, had or lacking, by screen; what the filter and the search
// leave; and which role gives each, said of somebody and of oneself.
import { describe, expect, it } from "vitest";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { UserAccess } from "@shared/userAccess/types";
import { accessCounts, accessSections, type AccessSection } from "./accessSections";
import { accessWords, givenText } from "./accessWords";

const access: UserAccess = {
  name: null,
  roles: [
    { id: "a", name: "Encargado" },
    { id: "b", name: "Mostrador" },
  ],
  can: [
    { id: "sell.charge", roleIds: ["b", "a"] },
    { id: "products.view", roleIds: ["b"] },
  ],
};
const none: UserAccess = { name: null, roles: [], can: [] };
const all = { filter: "all", query: "" } as const;
const idsOf = (sections: AccessSection[]): string[] =>
  sections.flatMap(({ groups }) => groups.flatMap(({ permissions }) => permissions.map(({ id }) => id)));
const permission = (id: string): PermissionDeclaration =>
  permissionCatalog.permissions.find((one) => one.id === id) as PermissionDeclaration;

describe("accessSections", () => {
  it("RF-US-38: every permission of the catalogue is in one of the two, by screen", () => {
    const sections = accessSections(access, all);
    expect(sections.map(({ kind, count }) => [kind, count])).toEqual([
      ["can", 2],
      ["cannot", permissionCatalog.permissions.length - 2],
    ]);
    expect(sections[0]?.groups.map(({ name }) => name)).toEqual(["Vender", "Productos y ficha"]);
    expect(idsOf(sections).sort()).toEqual(permissionCatalog.permissions.map(({ id }) => id).sort());
    expect(accessCounts(access)).toEqual({ can: 2, cannot: permissionCatalog.permissions.length - 2 });
  });

  it("RF-US-38: the filter leaves one of them, also with nothing in it", () => {
    expect(idsOf(accessSections(access, { filter: "can", query: "" }))).toEqual([
      "sell.charge",
      "products.view",
    ]);
    expect(accessSections(none, { filter: "can", query: "" })).toEqual([
      { kind: "can", count: 0, groups: [] },
    ]);
    expect(accessSections(access, { filter: "cannot", query: "" }).map(({ kind }) => kind)).toEqual([
      "cannot",
    ]);
  });

  it("RF-US-38: the search looks in the name, what it lets do and the screen, without capitals nor accents", () => {
    const found = (query: string): string[] => idsOf(accessSections(access, { filter: "all", query }));
    expect(found(" COBRARLA ")).toEqual(["sell.charge"]);
    expect(found("anular y")).toEqual(["sales.void"]);
    expect(found("sugerencias")).toEqual(["feedback.manage"]);
    expect(found("administracion")).toContain("users.access");
    expect(found("nada parecido")).toEqual([]);
  });
});

describe("the words", () => {
  it("RF-US-38: it says which role gives it, or which ones, to somebody and to oneself", () => {
    expect(givenText(accessWords(false), access, permission("sell.charge"))).toBe(
      "Puede · Se lo dan Encargado y Mostrador",
    );
    expect(givenText(accessWords(true), access, permission("products.view"))).toBe(
      "Podés · Te lo da Mostrador",
    );
  });
});
