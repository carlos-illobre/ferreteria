// CU-20 RF-CF-12 RF-CF-20: how a person reads each kind of copy, one or many: in «Copias de seguridad», in Anomalías
// and in what a restore test says of the copy that failed.
import type { BackupCopyKind } from "./types";

export const copyKindNames: Record<BackupCopyKind, { one: string; many: string }> = {
  frecuente: { one: "frecuente", many: "Frecuentes" },
  diaria: { one: "diaria", many: "Diarias" },
  semanal: { one: "semanal", many: "Semanales" },
  mensual: { one: "mensual", many: "Mensuales" },
  anual: { one: "anual", many: "Anuales" },
  manual: { one: "hecha a mano", many: "Hechas a mano" },
};
