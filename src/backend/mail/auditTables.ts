// What Actividad keeps of a mail (RF-CR-14, ADR-0062 §6): what for and how it ended; that it had an address and a subject, never which.
import type { AuditTablesFile } from "@backend/app/auditTables";
import type { MailState } from "@modules/mailer/shared/types";
import { mailFailureTexts } from "@shared/mail/mailFailureTexts";
import { mailUses } from "@shared/mail/mailUses";

const states: Record<MailState, string> = {
  sending: "Mandando",
  sent: "Mandado",
  failed: "No salió",
  unknown: "No sabemos si salió",
  notSent: "De prueba: no se mandó",
};

export const auditTables: AuditTablesFile["auditTables"] = {
  mail: {
    key: ["id"],
    names: {
      table: "Correo",
      fields: {
        ...{ id: "Correo", use_id: "Para qué", target_id: "Sobre qué", to_address: "A quién" },
        ...{ subject: "Asunto", attachment_name: "Adjunto", state: "Estado", failure: "Por qué no salió" },
      },
    },
    values: {
      state: states,
      failure: mailFailureTexts,
      use_id: Object.fromEntries(Object.values(mailUses).map(({ id, name }) => [id, name])),
    },
    targetsOf: () => [],
    ignore: ["asked_by", "asked_at", "ended_at"],
    personal: ["to_address", "subject", "attachment_name"],
    notPersonal: ["id", "use_id", "target_id", "state", "failure"],
  },
};
