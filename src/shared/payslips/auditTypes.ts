// The types of action of Recibos de sueldo (RF-RS-48, ADR-0050 §1.1): who loaded or changed what, never an amount, a CUIL, a mail nor a
// name: the employee goes by their number, as a customer does (RF-AU-14).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const declare = (what: string, words: string, icon: string): AuditTypeDeclaration => ({
  ...{ id: `payslips.${what}`, text: () => words, group: "Recibos de sueldo", icon, tone: "plain" },
});

export const auditTypes: readonly AuditTypeDeclaration[] = [
  declare("businessSaved", "Cambió los datos de un comercio", "store"),
  declare("employeeSaved", "Cambió los datos de un empleado", "users"),
  declare("emailChanged", "Cambió el correo de un empleado", "mail"),
  declare("logoSaved", "Cambió el logo de un comercio", "image-plus"),
  declare("settingSaved", "Completó un dato de sueldos", "calculator"),
  declare("scaleSaved", "Confirmó la escala de sueldos", "layers"),
];
