// The phrases of the types of action of the people, the sign-in and the anomalies (RF-AU-05, ADR-0050 §1.1): built
// from the entry's targets, with words of their own when the entry has none (a refusal before the role was read).
import { describe, expect, it } from "vitest";
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { auditTypes as admin } from "../admin/auditTypes";
import { auditTypes as anomalies } from "../anomalies/auditTypes";
import { auditTypes as feedback } from "../feedback/auditTypes";
import { auditTypes as login } from "../login/auditTypes";
import { auditTypes as roles } from "../roles/auditTypes";

const entry = (targets: AuditEntrySummary["targets"]): AuditEntrySummary => ({
  ...{ id: "e1", seq: 1, at: "2026-12-16T15:00:00.000Z", userId: "u1", type: "x" },
  ...{ outcome: "done", outcomeCode: null, counts: {}, targets },
});
const named = entry([
  { kind: "person", id: "u2", name: "usuario2@ejemplo.com" },
  { kind: "role", id: "r1", name: "Mostrador" },
  { kind: "costCategory", id: "Seguros", name: "Seguros" },
]);
const phrases = (types: readonly AuditTypeDeclaration[], of: AuditEntrySummary): [string, string][] =>
  types.map(({ id, text }) => [id, text(of)]);

describe("the phrases", () => {
  it("RF-AU-05: Administración and Roles name whom and which role", () => {
    expect(phrases([...admin, ...roles], named)).toEqual([
      ["admin.paramsSaved", "Cambió los parámetros"],
      ["admin.shopHoursSaved", "Cambió el horario del local"],
      ["admin.publicDataSaved", "Cambió los datos públicos"],
      ["admin.categoryAdded", "Agregó la categoría de costos fijos Seguros"],
      ["admin.categoryRemoved", "Sacó la categoría de costos fijos Seguros"],
      ["admin.userAdded", "Dejó entrar a usuario2@ejemplo.com"],
      ["admin.userRemoved", "Le sacó el acceso a usuario2@ejemplo.com"],
      ["admin.roleGiven", "Le dio el rol Mostrador a usuario2@ejemplo.com"],
      ["admin.roleTaken", "Le sacó el rol Mostrador a usuario2@ejemplo.com"],
      ["roles.saved", "Guardó el rol Mostrador"],
      ["roles.deleted", "Borró el rol Mostrador"],
    ]);
  });

  it("RF-AU-05: without the targets, words of their own", () => {
    expect(phrases([...admin, ...roles], entry([])).slice(3)).toEqual([
      ["admin.categoryAdded", "Agregó la categoría de costos fijos una categoría"],
      ["admin.categoryRemoved", "Sacó la categoría de costos fijos una categoría"],
      ["admin.userAdded", "Dejó entrar a una persona"],
      ["admin.userRemoved", "Le sacó el acceso a una persona"],
      ["admin.roleGiven", "Le dio el rol un rol a una persona"],
      ["admin.roleTaken", "Le sacó el rol un rol a una persona"],
      ["roles.saved", "Guardó el rol"],
      ["roles.deleted", "Borró el rol"],
    ]);
  });

  it("RF-AU-05, RF-AU-09: the sign-in, Sugerencias and Anomalías say what was done", () => {
    expect(phrases([...login, ...feedback, ...anomalies], named).map(([, text]) => text)).toEqual([
      "Entró con Google",
      "Entró con la huella",
      "Dejó entrar una compu con la huella",
      "Entró con la huella y dejó entrar una compu",
      "Entró en el celular con la huella, para conectarlo a una compu",
      "Entró en la compu con el QR",
      "Salió",
      "Registró la huella del celular",
      "Confirmó con la huella que es quien hace el cambio",
      "Confirmó con la huella un cambio en una compu",
      "Canceló la confirmación de un cambio",
      "Mandó una sugerencia",
      "Cambió el estado de una sugerencia",
      "Editó una sugerencia",
      "Comentó una sugerencia",
      "Editó su comentario en una sugerencia",
      "Borró su comentario de una sugerencia",
      "Marcó revisada una anomalía",
      "Usó el precio de la factura",
      "Pidió volver a contar un producto",
      "Vinculó un producto provisorio",
      "Registró una venta hecha sin internet que estaba para revisar",
      "Dejó sin registrar una venta hecha sin internet",
      "Descartó una planilla",
      "La pantalla mandó un error",
      "Pidió el lector nuevo de una planilla",
    ]);
  });
});
