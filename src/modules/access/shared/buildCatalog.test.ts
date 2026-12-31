// The catalogue of permissions (RF-US-15, RF-US-16, RF-US-17, ADR-0047 §1): groups, the closure of needs and every
// way a set of declarations fails to close.
import { describe, expect, it } from "vitest";
import { testDeclarations } from "../server/testDeclarations";
import { buildCatalog } from "./buildCatalog";
import { can, canAny } from "./can";
import type { PermissionDeclaration } from "./types";
import { withNeeds } from "./withNeeds";

const plain = (id: string, needs: string[] = []): PermissionDeclaration => ({
  id,
  group: "Notes",
  name: id,
  explanation: id,
  needs,
});

describe("buildCatalog", () => {
  it("RF-US-15: groups keep the order they first appear in, with their permissions", () => {
    const catalog = buildCatalog(testDeclarations);
    expect(catalog.groups.map(({ name }) => name)).toEqual(["notes", "pay", "people", "roles", "fixed"]);
    expect(catalog.groups[0]?.ids).toEqual(["notes.view", "notes.edit", "notes.publish"]);
  });

  it("RF-US-16: a permission needs what its needs need, too", () => {
    const catalog = buildCatalog(testDeclarations);
    expect(catalog.closure.get("notes.publish")).toEqual(["notes.edit", "notes.view"]);
    expect(catalog.closure.get("notes.view")).toEqual([]);
  });

  it("RF-US-17: the exclusive permissions are known apart", () => {
    expect([...buildCatalog(testDeclarations).exclusive]).toEqual([
      "fixed.giveOwner",
      "fixed.giveBoss",
      "fixed.editBoss",
      "fixed.removeAccount",
    ]);
  });

  it("RF-US-29: the permissions that ask to confirm who acts are known apart", () => {
    const catalog = buildCatalog([plain("a"), { ...plain("b"), confirm: true }]);
    expect([...catalog.confirm]).toEqual(["b"]);
  });

  it("RF-US-17 RF-US-29: and the ones that guard a role, and whose giving asks for a proof", () => {
    const catalog = buildCatalog([
      { ...plain("a"), guarded: true },
      { ...plain("b"), provenGiving: true },
    ]);
    expect([[...catalog.guarded], [...catalog.provenGiving]]).toEqual([["a"], ["b"]]);
  });

  it.each([
    ["an unknown id in needs", [plain("a", ["b"])], "Permission a needs unknown b."],
    ["a repeated id", [plain("a"), plain("a")], "Permission a is declared twice."],
    ["a cycle", [plain("a", ["b"]), plain("b", ["a"])], "Permissions a → b → a form a cycle."],
    [
      "an exclusive one with needs",
      [plain("a"), { ...plain("b", ["a"]), exclusive: true }],
      "Exclusive permission b",
    ],
    ["an exclusive one needed", [{ ...plain("a"), exclusive: true }, plain("b", ["a"])], "needs exclusive a"],
  ] as const)("ADR-0047 §1: it refuses %s, so the server does not start", (_, declarations, message) => {
    expect(() => buildCatalog(declarations)).toThrow(message);
  });
});

describe("withNeeds and can", () => {
  const catalog = buildCatalog(testDeclarations);

  it("RF-US-16: adds what each permission needs and drops ids the catalogue no longer has", () => {
    expect([...withNeeds(catalog, ["notes.publish", "notes.gone"])].sort()).toEqual([
      "notes.edit",
      "notes.publish",
      "notes.view",
    ]);
  });

  it("RF-US-19: can asks for one permission, canAny for any of several", () => {
    const permissions = new Set(["notes.view"]);
    expect(can(permissions, "notes.view")).toBe(true);
    expect(can(permissions, "notes.edit")).toBe(false);
    expect(canAny(permissions, ["notes.edit", "notes.view"])).toBe(true);
    expect(canAny(permissions, ["notes.edit"])).toBe(false);
  });
});
