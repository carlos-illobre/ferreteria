// CU-20 RF-CF-12 RF-CF-20: how «Copias de seguridad» says an operation, a kind of copy, a size and a time.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { BackupCopyKind, BackupRunShown } from "@shared/backup/types";

export const copyKindNames: Record<BackupCopyKind, { one: string; many: string }> = {
  frecuente: { one: "frecuente", many: "Frecuentes" },
  diaria: { one: "diaria", many: "Diarias" },
  semanal: { one: "semanal", many: "Semanales" },
  mensual: { one: "mensual", many: "Mensuales" },
  anual: { one: "anual", many: "Anuales" },
  manual: { one: "hecha a mano", many: "Hechas a mano" },
};

const operationNames: Record<Exclude<BackupRunShown["operation"], "copy">, string> = {
  test: "Prueba de restauración",
  restore: "Restauración desde la terminal",
  alert: "Alerta",
};

// «Copia diaria», «Prueba de restauración».
export const runTitle = ({ operation, copyKind }: Pick<BackupRunShown, "operation" | "copyKind">): string =>
  operation === "copy"
    ? `Copia ${copyKind ? copyKindNames[copyKind].one : ""}`.trim()
    : operationNames[operation];

const MB = 1_000_000;

// «12,9 MB», «128 MB», «1,4 GB»: as Drive says it.
export const sizeText = (bytes: number): string => {
  const mb = bytes / MB;
  if (mb >= 1000) return `${formatDecimal(Math.round(mb / 100) / 10)} GB`;
  return `${formatDecimal(mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10)} MB`;
};

// «4 minutos», «menos de un minuto».
export const durationText = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "menos de un minuto";
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
};
