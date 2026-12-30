// What Ferrebress sends mails for (RF-CR-02, RF-CR-06, ADR-0062 §1): each with its permission and its fixed text. A new one is an entry here.
import type { MailUse } from "@modules/mailer/shared/types";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { monthName } from "@modules/payslip/shared/monthName";
import { plainName } from "../payslips/plainName";

export interface AppMailUse<P> extends MailUse<P> {
  // How the mail starts anywhere but in production (RF-CR-12): whoever gets it knows it is worth nothing.
  testLine: string;
}

const test: AppMailUse<null> = {
  id: "test",
  name: "Correo de prueba",
  permission: "secrets.manage",
  subject: () => "Prueba del correo de Ferrebress",
  text: () => "Si leés esto, Ferrebress puede mandar correos desde este Gmail.\n\nNo hace falta contestar.",
  testLine: "Este es un correo de la instalación de pruebas.",
  attachment: null,
};

export interface PayslipMail {
  // «2026-12».
  month: string;
  business: string;
  // «Apellido, Nombre».
  employee: string;
  // The whole address that opens it, and the last day it does («2027-01-15»).
  link: string;
  until: string;
}

// RF-RS-36 RF-RS-38 RF-RS-71: who sends it, to whom and why, never an amount; the address on sight, alone on its line, and what it asks for.
const payslip: AppMailUse<PayslipMail> = {
  id: "payslip",
  name: "Recibo de sueldo",
  permission: "payroll.issue",
  subject: ({ month, business }) =>
    `Tu recibo de sueldo de ${monthName(month)} de ${month.slice(0, 4)} · ${business}`,
  sender: ({ business }) => business,
  text: ({ month, business, employee, link, until }) =>
    [
      `Hola, ${plainName(employee)}:`,
      `${business} te manda tu recibo de sueldo de ${monthName(month)} de ${month.slice(0, 4)}.`,
      `Abrilo desde el celular que vinculaste en el local:\n${link}`,
      `Te va a pedir la huella, la cara o la clave con la que desbloqueás el celular. El enlace sirve hasta el ${dayMonthYear(until)}.`,
      "Por favor, imprimilo, firmalo y devolvelo en el local.",
      `No te pedimos contraseñas ni datos del banco. Si no esperabas este correo, no abras el enlace y avisale a ${business}.`,
    ].join("\n\n"),
  testLine: "Este es un recibo de prueba: no tiene validez.",
  attachment: null,
};

export interface PhoneMail {
  business: string;
  employee: string;
  // «16/12/2026 a las 12:00».
  when: string;
}

// RF-RS-67: whoever gets the receipts knows that a phone was linked to open them.
const payslipPhone: AppMailUse<PhoneMail> = {
  id: "payslipPhone",
  name: "Celular vinculado",
  permission: "payroll.issue",
  subject: ({ business }) => `Se vinculó un celular para ver tus recibos de sueldo · ${business}`,
  sender: ({ business }) => business,
  text: ({ business, employee, when }) =>
    [
      `Hola, ${plainName(employee)}:`,
      `El ${when} se vinculó un celular para abrir los recibos de sueldo que te manda ${business}.`,
      "Si fuiste vos, no hace falta que hagas nada.",
      "Si no fuiste vos, avisá en el local para que lo desvinculen.",
    ].join("\n\n"),
  testLine: "Este es un correo de la instalación de pruebas.",
  attachment: null,
};

export const mailUses = { test, payslip, payslipPhone };
