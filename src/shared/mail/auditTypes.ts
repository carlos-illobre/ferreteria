// The types of action of the business Gmail (RF-CR-14, RF-AU-05, ADR-0062 §6): its keys, its connection and its test. Never the mailbox nor an address.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Claves de servicios";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "mail.clientSaved",
    text: () => "Cargó las claves de Google del correo del negocio",
    group,
    icon: "code",
    tone: "plain",
  },
  { id: "mail.connected", text: () => "Conectó el Gmail del negocio", group, icon: "zap", tone: "plain" },
  {
    id: "mail.disconnected",
    text: () => "Desconectó el Gmail del negocio",
    group,
    icon: "shield-alert",
    tone: "destructive",
  },
  {
    id: "mail.tested",
    text: () => "Mandó un correo de prueba",
    group,
    icon: "message-square-text",
    tone: "plain",
  },
];
