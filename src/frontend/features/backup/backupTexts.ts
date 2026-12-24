// CU-20 RF-CF-12 RF-CF-20: how «Copias de seguridad» says an operation and a time.
import { copyKindNames } from "@shared/backup/copyKindNames";
import type { BackupRunShown } from "@shared/backup/types";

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

// «4 minutos», «menos de un minuto».
export const durationText = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "menos de un minuto";
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
};
