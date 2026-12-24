// The tables of roles and permissions the routes change by hand (ADR-0050 §2; RF-AU-05, RF-AU-12): a role, its
// permissions (replaced whole when it is saved: the ones before go, the ones after come) and who holds which role.
// The rows of the last two carry only ids: the role's own row names it, and whoever gives or takes a role names
// the person and the role (auditSummary).
import type { AuditTablesFile } from "@backend/app/auditTables";

export const auditTables: AuditTablesFile["auditTables"] = {
  role: {
    key: ["id"],
    names: {
      table: "Rol",
      fields: { id: "Rol", name: "Nombre", description: "Descripción", version: "Versión" },
    },
    targetsOf: (row) => [{ kind: "role", id: String(row["id"]), name: String(row["name"]) }],
    ignore: ["name_key", "created_at"],
    notPersonal: ["id", "name", "description", "version"],
  },
  role_permission: {
    key: ["role_id", "permission"],
    names: { table: "Permiso de un rol", fields: { role_id: "Rol", permission: "Permiso" } },
    targetsOf: () => [],
    notPersonal: ["role_id", "permission"],
  },
  user_role: {
    key: ["user_id", "role_id"],
    names: { table: "Rol de una persona", fields: { user_id: "Persona", role_id: "Rol" } },
    targetsOf: () => [],
    notPersonal: ["user_id", "role_id"],
  },
};
