// How a mail ended, in words (RF-CR-08): never «recibido», since nobody knows.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { MailState, ShownMail } from "@modules/mailer/shared/types";
import { shopTime } from "../shopHours/shopTime";
import { mailFailureTexts } from "./mailFailureTexts";

// «a las 10:32», with its day when it is not today.
const whenOf = (at: Date, now: Date): string => {
  const day = shopTime.dayOf(at);
  const time = `a las ${shopTime.clockOf(at)}`;
  return day === shopTime.dayOf(now) ? time : `el ${dayMonthYear(day)} ${time}`;
};

type Ended = Pick<ShownMail, "askedAt" | "endedAt" | "failure">;

const texts: Record<MailState, (mail: Ended, now: Date) => string> = {
  sending: () => "Mandando",
  sent: ({ askedAt, endedAt }, now) => `Mandado ${whenOf(new Date(endedAt ?? askedAt), now)}`,
  failed: ({ failure }) => `No salió: ${mailFailureTexts[failure ?? "refused"]}.`,
  unknown: () => "No sabemos si salió. Fijate en Enviados del Gmail del negocio.",
  notSent: () => "De prueba: no se mandó",
};

export const mailStateText = (mail: Ended & Pick<ShownMail, "state">, now: Date): string =>
  texts[mail.state](mail, now);
