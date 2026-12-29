// One mail, asked for by one person (ADR-0062 §3 to §5, RF-CR-06 to RF-CR-12): checked, written as on its way within the cap of the day, handed to Google and
// written as it ended. It is written before Google is asked, so a stop in the middle leaves a trace. While one of the same use and target is on its way, asking again sends no
// other. Where canSend is false it is written as not sent and Google is never asked: the check is here, not in who calls.
import type { Transaction } from "kysely";
import type { MailState, MailUse, ShownMail } from "../shared/types";
import {
  attachmentFileName,
  attachmentTypes,
  buildMessage,
  type MailAttachment,
  type MailMessage,
} from "./buildMessage";
import { isMailAddress } from "./isMailAddress";
import type { MailAccount, MailHost } from "./mailHost";
import { readMails, staleBefore } from "./readMails";
import { sendThroughGmail, type Handed } from "./sendThroughGmail";
import { settleMails } from "./settleMails";
import type { MailerTables } from "./tables";

export interface MailOrder<P> {
  use: MailUse<P>;
  params: P;
  to: string;
  // What it is about, if anything (a receipt): the host's id.
  targetId: string | null;
  attachment?: MailAttachment;
  askedBy: string;
}

export interface MailSender extends MailHost {
  // Whether this installation sends for real (RF-CR-12).
  canSend: boolean;
  // null: no mailbox connected.
  account: MailAccount | null;
}

// Nothing was written nor sent.
export type MailRefusal = "notConnected" | "badAddress" | "badAttachment" | "dayLimit";

export type MailAnswer = { refused: MailRefusal } | { mail: ShownMail };

const isAttachmentRight = <P>({ use, attachment }: MailOrder<P>, maxBytes: number): boolean =>
  attachment
    ? attachmentTypes[attachment.type].kind === use.attachment && attachment.bytes.length <= maxBytes
    : use.attachment === null;

const refusalOf = <P>(sender: MailSender, order: MailOrder<P>): MailRefusal | null => {
  if (sender.canSend && !sender.account) return "notConnected";
  if (!isMailAddress(order.to)) return "badAddress";
  return isAttachmentRight(order, sender.limits.attachmentBytes) ? null : "badAttachment";
};

const isDayFull = async (sender: MailSender, trx: Transaction<MailerTables>, now: Date): Promise<boolean> => {
  const { count } = await trx
    .selectFrom("mail")
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .where("asked_at", ">=", sender.dayStart(now).toISOString())
    .executeTakeFirstOrThrow();
  return Number(count) >= sender.limits.mailsPerDay;
};

const rowOf = <P>(sender: MailSender, order: MailOrder<P>, now: Date): MailerTables["mail"] => ({
  id: sender.newId(now),
  use_id: order.use.id,
  target_id: order.targetId,
  to_address: order.to,
  subject: order.use.subject(order.params),
  attachment_name: order.attachment ? attachmentFileName(order.attachment) : null,
  asked_by: order.askedBy,
  asked_at: now.toISOString(),
  state: sender.canSend ? "sending" : "notSent",
  failure: null,
  ended_at: sender.canSend ? null : now.toISOString(),
});

type Written = { refused: MailRefusal } | { isNew: boolean; row: Pick<MailerTables["mail"], "id"> };

const write = <P>(sender: MailSender, order: MailOrder<P>): Promise<Written> =>
  sender.db.transaction().execute(async (trx) => {
    const now = sender.clock();
    await settleMails(trx, { now, before: staleBefore(sender) });
    const [last] = await readMails({ ...sender, db: trx }, { useId: order.use.id, targetId: order.targetId });
    if (last?.state === "sending") return { isNew: false, row: last };
    if (await isDayFull(sender, trx, now)) return { refused: "dayLimit" };
    const row = rowOf(sender, order, now);
    await trx.insertInto("mail").values(row).execute();
    return { isNew: true, row };
  });

const messageOf = <P>(account: MailAccount, { use, params, to, attachment }: MailOrder<P>): MailMessage => ({
  from: account.address,
  to,
  subject: use.subject(params),
  text: use.text(params),
  attachment,
});

const end = async (sender: MailSender, id: string, handed: Handed): Promise<void> => {
  const state: MailState = handed.state;
  await sender.db
    .updateTable("mail")
    .set({
      state,
      failure: "failure" in handed ? handed.failure : null,
      ended_at: sender.clock().toISOString(),
    })
    .where("id", "=", id)
    .execute();
};

const shown = async <P>(sender: MailSender, order: MailOrder<P>, id: string): Promise<MailAnswer> => {
  const mails = await readMails(sender, { useId: order.use.id, targetId: order.targetId });
  return { mail: mails.find((mail) => mail.id === id) as ShownMail };
};

const handToGoogle = async <P>(sender: MailSender, order: MailOrder<P>, id: string): Promise<void> => {
  // Without canSend nothing goes to Google, whatever account there is (RF-CR-12).
  if (!sender.canSend || !sender.account) return;
  const deps = { fetch: sender.fetch, signal: AbortSignal.timeout(sender.limits.seconds * 1000) };
  const message = buildMessage(messageOf(sender.account, order));
  await end(sender, id, await sendThroughGmail(deps, sender.account, message));
};

export const sendMail = async <P>(sender: MailSender, order: MailOrder<P>): Promise<MailAnswer> => {
  const refused = refusalOf(sender, order);
  if (refused) return { refused };
  const written = await write(sender, order);
  if ("refused" in written) return written;
  if (written.isNew) await handToGoogle(sender, order, written.row.id);
  return shown(sender, order, written.row.id);
};
