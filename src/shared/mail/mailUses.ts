// What Ferrebress sends mails for (RF-CR-02, RF-CR-06, ADR-0062 §1): each with its permission and its fixed text. A new one is an entry here.
import type { MailUse } from "@modules/mailer/shared/types";

const test: MailUse<null> = {
  id: "test",
  name: "Correo de prueba",
  permission: "secrets.manage",
  subject: () => "Prueba del correo de Ferrebress",
  text: () => "Si leés esto, Ferrebress puede mandar correos desde este Gmail.\n\nNo hace falta contestar.",
  attachment: null,
};

export const mailUses = { test };
