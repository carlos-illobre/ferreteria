// RF-RS-31 RF-RS-40 RF-RS-43 RF-CR-08: how the mails of a receipt read: in the list, on the receipt and to whoever voids it. Never «recibido»: nobody knows.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { MailState, ShownMail } from "@modules/mailer/shared/types";
import { mailFailureTexts } from "@shared/mail/mailFailureTexts";
import type { ReceiptsData, SentReceipt } from "@shared/payslips/types";
import { shopTime } from "@shared/shopHours/shopTime";

const dayOf = (instant: string): string => dayMonthYear(shopTime.dayOf(new Date(instant)));

const inList: Record<MailState, (askedAt: string) => string> = {
  sent: (askedAt) => `Mandado ${dayOf(askedAt)}`,
  sending: () => "Mandando",
  failed: () => "No salió",
  unknown: () => "No se sabe",
  notSent: () => "De prueba",
};

export const lastMailText = (mail: ReceiptsData["receipts"][number]["mail"]): string =>
  mail ? inList[mail.state](mail.askedAt) : "—";

const onReceipt: Record<MailState, (mail: ShownMail) => string> = {
  sent: ({ to, askedAt }) => `Mandado el ${dayOf(askedAt)} ${shopTime.clockOf(new Date(askedAt))} a ${to}`,
  sending: ({ to }) => `Mandando a ${to}`,
  failed: ({ to, failure }) => `No salió a ${to}: ${mailFailureTexts[failure ?? "refused"]}.`,
  unknown: ({ to }) => `No sabemos si salió a ${to}. Fijate en Enviados del Gmail del negocio.`,
  notSent: () => "De prueba: no se mandó",
};

export const mailText = (mail: ShownMail): string => onReceipt[mail.state](mail);

// RF-RS-40: what became of its link; null: it has none, or it did not go out.
const linkTexts = {
  live: (until: string): string => `Vence el ${until}.`,
  expired: (until: string): string => `Venció el ${until}.`,
  ended: (): string => "Ese enlace ya no sirve.",
};
export const linkText = ({ link }: SentReceipt): string | null => {
  if (!link) return null;
  const opened =
    link.openedAt &&
    `Lo abrió el ${dayOf(link.openedAt)} a las ${shopTime.clockOf(new Date(link.openedAt))}.`;
  return [opened, linkTexts[link.state](dayOf(link.expiresAt))].filter(Boolean).join(" ");
};
// RF-RS-72: whether to say where to look for it: sent, still good, and nobody opened it.
export const isUnopened = ({ state, link }: SentReceipt): boolean =>
  state === "sent" && link?.state === "live" && link.openedAt === null;

const names = new Intl.ListFormat("es-AR");
const toOf = (mails: readonly ShownMail[]): string[] => [...new Set(mails.map(({ to }) => to))];

// To whom it may have gone: whoever voids it has to tell them.
export const warnTexts = (sent: readonly ShownMail[]): string[] => {
  const gone = toOf(sent.filter(({ state }) => state === "sent"));
  const maybe = toOf(sent.filter(({ state }) => state === "unknown" || state === "sending")).filter(
    (to) => !gone.includes(to),
  );
  return [
    ...(gone.length > 0 ? [`Ya se mandó a ${names.format(gone)}. Avisale que no vale.`] : []),
    ...(maybe.length > 0 ? [`Puede haberle llegado a ${names.format(maybe)}. Avisale que no vale.`] : []),
  ];
};
