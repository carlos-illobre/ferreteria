// The tables Administración's routes change by hand (ADR-0050 §2, §8; RF-AU-05, RF-AU-14): who may sign in (the
// staff's name and email are kept as they are, with their before and after), the parameters and the shop's hours, «Datos públicos»,
// and the categories of fixed costs. An account is read by its email: authorizing one removed before brings back
// the same row, which keeps its id.
import type { PublicSettingId } from "@shared/admin/publicSettings";
import { recipeModels } from "@shared/reading/recipeModels";
import { aiModels } from "@shared/reading/aiModels";
import type { AuditTablesFile } from "@backend/app/auditTables";

// S4 UI-18: each public setting as its screen names it.
const publicSettingNames: Readonly<Record<string, string>> = {
  contactEmail: "Correo de Privacidad",
  issuesRepo: "Proyecto de GitHub",
  gmailClientId: "Proyecto de Google del correo",
  photoAiModel: "Modelo que lee las fotos",
  recipeAiModel: "Modelo para las listas de proveedores nuevas",
  // No longer a setting: only for the entries of when it was (ADR-0034 §1).
  photoAiPlan: "Cuenta de la IA que lee las fotos",
} satisfies Record<PublicSettingId | "photoAiPlan", string>;

// ADR-0034 §1: the values that are an id, as the screen says them.
const publicValueNames: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries({ ...recipeModels, ...aiModels }).map(([id, { name }]) => [id, name])),
  // Of photoAiPlan.
  ...{ free: "Gratis", paid: "Paga" },
};

export const auditTables: AuditTablesFile["auditTables"] = {
  authorized_user: {
    key: ["email"],
    names: {
      table: "Persona",
      fields: { id: "Persona", email: "Correo", name: "Nombre", removed_at: "Sin acceso desde" },
    },
    targetsOf: (row) => [
      { kind: "person", id: String(row["id"]), name: String(row["name"] ?? row["email"]) },
    ],
    ignore: ["created_at", "last_seen_at"],
    notPersonal: ["id", "email", "removed_at", "name"],
  },
  param: {
    key: ["id"],
    names: { table: "Parámetro", fields: { id: "Parámetro", value_e4: "Valor" } },
    targetsOf: (row) => [{ kind: "param", id: String(row["id"]), name: String(row["id"]) }],
    ignore: ["updated_at"],
    notPersonal: ["id", "value_e4"],
  },
  // RF-CF-16: «Datos públicos», with their before and after: the store's public contact, not a person's data.
  public_setting: {
    key: ["id"],
    names: { table: "Dato público", fields: { id: "Dato", value: "Valor" } },
    targetsOf: (row) => [
      {
        kind: "publicSetting",
        id: String(row["id"]),
        name: publicSettingNames[String(row["id"])] ?? String(row["id"]),
      },
    ],
    values: { id: publicSettingNames, value: publicValueNames },
    ignore: ["updated_at"],
    notPersonal: ["id", "value"],
  },
  // Making room for one moves the others' position: only which ones are listed counts.
  fixed_cost_category: {
    key: ["name"],
    names: { table: "Categoría de costos fijos", fields: { name: "Nombre" } },
    targetsOf: (row) => [{ kind: "costCategory", id: String(row["name"]), name: String(row["name"]) }],
    ignore: ["position"],
    notPersonal: ["name"],
  },
};
