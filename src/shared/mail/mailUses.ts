// What Ferrebress sends mails for (RF-CR-02, RF-CR-06, ADR-0062 §1): each with its permission and its fixed text. A new one is an entry here.
import type { MailUse } from "@modules/mailer/shared/types";
import { monthName } from "@modules/payslip/shared/monthName";

const test: MailUse<null> = {
  id: "test",
  name: "Correo de prueba",
  permission: "secrets.manage",
  subject: () => "Prueba del correo de Ferrebress",
  text: () => "Si leés esto, Ferrebress puede mandar correos desde este Gmail.\n\nNo hace falta contestar.",
  attachment: null,
};

export interface PayslipMail {
  // «2026-12».
  month: string;
  business: string;
}

// RF-RS-36 RF-RS-38: the month and the business, never an amount.
const payslip: MailUse<PayslipMail> = {
  id: "payslip",
  name: "Recibo de sueldo",
  permission: "payroll.issue",
  subject: ({ month, business }) =>
    `Tu recibo de sueldo de ${monthName(month)} de ${month.slice(0, 4)} · ${business}`,
  text: ({ month }) =>
    `Te mandamos tu recibo de sueldo de ${monthName(month)}. Se abre con tu número de DNI. Por favor, imprimilo, firmalo y devolvelo en el local.`,
  attachment: "pdf",
};

export const mailUses = { test, payslip };
