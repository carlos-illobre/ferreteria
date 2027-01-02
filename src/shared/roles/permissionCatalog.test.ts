// Ferrebress's catalogue (RF-US-15, RF-US-17, ADR-0047 §1): it closes (else the server would not start), and it is
// exactly the table of permisos.md, which is the sum of every feature's permissions.ts.
import { describe, expect, it } from "vitest";
import table from "../../../docs/requerimientos/permisos.md?raw";
import { withNeeds } from "@modules/access/shared/withNeeds";
import { administratorPermissions, businessRoles, superAdministratorPermissions } from "./factoryRoles";
import { permissionCatalog } from "./permissionCatalog";

interface Row {
  group: string;
  id: string;
  name: string;
  explanation: string;
  needs: string[];
  fixed: string;
}

const cells = (line: string): string[] =>
  line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

const unquoted = (cell: string): string => cell.replaceAll("`", "");

// The rows of the catalogue's table (its seven columns); an empty «Pantalla» cell continues the group above.
const documented = (): Row[] => {
  const lines = table.split("\n").filter((line) => /^\| [^|]*\| `/.test(line) && cells(line).length === 7);
  let group = "";
  return lines.map((line) => {
    const [screen, id, name, explanation, needs, fixed] = cells(line) as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    group = screen === "" ? group : screen.replace(/ \(P-.*\)$/, "");
    const needIds = needs === "—" ? [] : needs.split(",").map((need) => unquoted(need.trim()));
    return { group, id: unquoted(id), name, explanation, needs: needIds, fixed };
  });
};

describe("permissionCatalog", () => {
  it("RF-US-15: every permission of permisos.md, with its screen, name, explanation and needs", () => {
    const declared = permissionCatalog.permissions.map(({ id, group, name, explanation, needs }) => ({
      group,
      id,
      name,
      explanation,
      needs: [...needs],
    }));
    const rows = documented().map(({ group, id, name, explanation, needs }) => ({
      group,
      id,
      name,
      explanation,
      needs,
    }));
    expect(rows).toHaveLength(47);
    const byId = (a: { id: string }, b: { id: string }): number => a.id.localeCompare(b.id);
    expect(declared.sort(byId)).toEqual(rows.sort(byId));
  });

  it("RF-US-15: Roles groups them by screen in the order of permisos.md, which is the menu's", () => {
    expect(permissionCatalog.permissions.map(({ id }) => id)).toEqual(documented().map(({ id }) => id));
  });

  it("RF-US-17: the exclusive ones are the ones permisos.md marks exclusive", () => {
    const exclusive = documented()
      .filter(({ fixed }) => fixed === "exclusivo")
      .map(({ id }) => id);
    expect([...permissionCatalog.exclusive].sort()).toEqual(exclusive.sort());
  });

  it("RF-US-37: each role that comes with the installation has what permisos.md says, and nothing exclusive", () => {
    const withIt = (role: string): string[] =>
      documented()
        .filter(({ fixed }) => fixed.split(/[,;] /).includes(role))
        .map(({ id }) => id);
    const all = [{ name: "Administrador", permissions: administratorPermissions }, ...businessRoles];
    for (const { name, permissions } of all) {
      expect([name, [...permissions].sort()]).toEqual([name, withIt(name).sort()]);
      expect(permissions.filter((id) => permissionCatalog.exclusive.has(id))).toEqual([]);
      // Nothing it needs is left out: Roles shows it whole.
      expect([...withNeeds(permissionCatalog, permissions)].sort()).toEqual([...permissions].sort());
    }
  });

  it("RF-CF-30: the copies come only with the SuperAdministrador, and giving them asks who one is", () => {
    const copies = permissionCatalog.groups.find(({ name }) => name === "Copias de seguridad")?.ids ?? [];
    const added = superAdministratorPermissions.filter((id) => !administratorPermissions.includes(id));
    const given = copies.filter((id) => !permissionCatalog.exclusive.has(id));
    expect([...added]).toEqual(given);
    expect(given.filter((id) => !permissionCatalog.provenGiving.has(id))).toEqual([]);
  });

  it("RF-RS-45: only Contador and RRHH come with a salary permission: not the Administrador", () => {
    const paid = [{ name: "Administrador", permissions: administratorPermissions }, ...businessRoles];
    const withSalaries = paid.filter(({ permissions }) =>
      permissions.some((id) => id.startsWith("payroll.")),
    );
    expect(withSalaries.map(({ name }) => name)).toEqual(["Contador", "RRHH"]);
  });

  it("RF-US-29 RF-RS-46: every exclusive one and the ones permisos.md marks ask to confirm who acts, and no other does", () => {
    const marked = documented()
      .filter(({ fixed }) => fixed.includes("confirma"))
      .map(({ id }) => id);
    expect(marked).toEqual(["payroll.issue", "backups.copy", "backups.settings"]);
    expect([...permissionCatalog.confirm].sort()).toEqual([...permissionCatalog.exclusive, ...marked].sort());
  });
});
