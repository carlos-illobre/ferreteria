// The types of action of Copias de seguridad (RF-AU-05, RF-CF-20, ADR-0050 §1.1, ADR-0048 §11.9): what a person does
// with the copies. What the system does alone (scheduled copies, tests, retention) and a restore from the terminal
// are no action of a person in the app (RF-AU-02).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Copias de seguridad";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "backup.settingsSaved",
    text: () => "Cambió los ajustes de las copias",
    group,
    icon: "timer",
    tone: "plain",
  },
  { id: "backup.copyAsked", text: () => "Pidió una copia de seguridad", group, icon: "box", tone: "plain" },
  {
    id: "backup.driveConnected",
    text: () => "Conectó Google Drive para las copias",
    group,
    icon: "cable",
    tone: "plain",
  },
  {
    id: "backup.driveDisconnected",
    text: () => "Desconectó Google Drive de las copias",
    group,
    icon: "cloud-off",
    tone: "destructive",
  },
  {
    id: "backup.recoverPrepared",
    text: () => "Preparó una copia para recuperarla",
    group,
    icon: "download",
    tone: "plain",
  },
  {
    id: "backup.recoverLeft",
    text: () => "Dejó de recuperar una copia",
    group,
    icon: "redo-2",
    tone: "plain",
  },
  {
    id: "backup.recovered",
    text: () => "Recuperó una copia de seguridad",
    group,
    icon: "clock",
    tone: "destructive",
  },
  {
    id: "backup.beforeDeleted",
    text: () => "Borró una base de antes de recuperar una copia",
    group,
    icon: "hash",
    tone: "destructive",
  },
];
