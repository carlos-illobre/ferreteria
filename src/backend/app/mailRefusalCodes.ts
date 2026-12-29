// RF-CR-08, RF-AU-10: how the server refuses a mail it did not even try.
import type { MailRefusal } from "@modules/mailer/server/sendMail";

export const mailRefusalCodes: Record<MailRefusal, string> = {
  notConnected: "mail_not_connected",
  badAddress: "mail_bad_address",
  badAttachment: "mail_bad_attachment",
  dayLimit: "mail_day_limit",
};
