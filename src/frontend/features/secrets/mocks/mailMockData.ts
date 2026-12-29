// Invented states of the business Gmail for the mock backend of Claves de servicios (CU-28, ADR-0046): one scenario each, taken from /secrets?gmail=<scenario>.
import type { MailData } from "@shared/mail/types";

const clientId = "123-de-prueba.apps.googleusercontent.com";
const none = { mailbox: null, lastTest: null };
const mailbox = { address: "negocio@ejemplo.com", since: "2027-01-04T13:00:00.000Z" };

export const mailMockData = {
  noClient: (): MailData => ({ connection: "noClient", clientId: null, ...none }),
  disconnected: (): MailData => ({ connection: "disconnected", clientId, ...none }),
  connected: (): MailData => ({ connection: "connected", clientId, mailbox, lastTest: null }),
  tested: (): MailData => ({
    ...{ connection: "connected", clientId, mailbox },
    lastTest: { state: "sent", text: "Mandado a las 10:32", preview: null },
  }),
  // RF-CR-12: an installation of tests.
  notSent: (): MailData => ({
    ...{ connection: "connected", clientId, mailbox },
    lastTest: {
      state: "notSent",
      text: "De prueba: no se mandó",
      preview: {
        ...{ to: mailbox.address, subject: "Prueba del correo de Ferrebress", attachmentName: null },
        text: "Si leés esto, Ferrebress puede mandar correos desde este Gmail.\n\nNo hace falta contestar.",
      },
    },
  }),
  closed: (): MailData => ({ connection: "closed", clientId: null, ...none }),
} satisfies Record<string, () => MailData>;

export type MailScenario = keyof typeof mailMockData;
