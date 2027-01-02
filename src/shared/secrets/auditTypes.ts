// The types of action of the secrets screen (RF-AU-05, ADR-0050 §1.1, ADR-0049 §3): a key loaded or replaced, and one
// deleted, named by the key (never its value). A key refused by its test is the first one, rejected with why. The
// GitHub project of the requests changed (S3 SRV-2), with its before and after, or refused by the key's test; and so the AI model (ADR-0034 §1).
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

const secret = (entry: AuditEntrySummary): string => targetName(entry, "secret", "una clave");

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "secrets.saved",
    text: (entry) => `Cargó ${secret(entry)}`,
    group: "Claves de servicios",
    icon: "upload",
    tone: "plain",
  },
  {
    id: "secrets.deleted",
    text: (entry) => `Borró ${secret(entry)}`,
    group: "Claves de servicios",
    icon: "trash",
    tone: "destructive",
  },
  {
    id: "secrets.repoSaved",
    text: () => "Cambió el proyecto de GitHub de los pedidos de lectores",
    group: "Claves de servicios",
    icon: "external-link",
    tone: "plain",
  },
  {
    id: "secrets.modelSaved",
    text: () => "Eligió el modelo de IA que lee las fotos",
    group: "Claves de servicios",
    icon: "scan-text",
    tone: "plain",
  },
  {
    id: "secrets.recipeModelSaved",
    text: () => "Eligió el modelo de IA para las listas de proveedores nuevas",
    group: "Claves de servicios",
    icon: "sparkles",
    tone: "plain",
  },
];
