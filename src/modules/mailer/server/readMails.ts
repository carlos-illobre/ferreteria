// The mails of a use, the last one first (RF-CR-08): of one thing it sent, or of all. One on its way for longer than any send lasts shows as unknown.
import type { MailState, ShownMail } from "../shared/types";
import type { MailHost } from "./mailHost";
import type { MailerTables } from "./tables";

type Row = MailerTables["mail"];

// Twice what a send may take, for what goes on around it.
export const staleBefore = ({ clock, limits }: Pick<MailHost, "clock" | "limits">): Date =>
  new Date(clock().getTime() - limits.seconds * 2000);

export const shownMail = (row: Row, state: MailState = row.state): ShownMail => ({
  id: row.id,
  targetId: row.target_id,
  state,
  failure: row.failure,
  to: row.to_address,
  subject: row.subject,
  attachmentName: row.attachment_name,
  askedAt: row.asked_at,
  endedAt: row.ended_at,
});

export interface MailsAsked {
  useId: string;
  // null: about nothing. Without it, those of every one.
  targetId?: string | null;
}

export const readMails = async (
  host: Pick<MailHost, "db" | "clock" | "limits">,
  { useId, targetId }: MailsAsked,
): Promise<ShownMail[]> => {
  const ofUse = host.db.selectFrom("mail").selectAll().where("use_id", "=", useId);
  const asked =
    targetId === undefined ? ofUse : ofUse.where("target_id", targetId === null ? "is" : "=", targetId);
  const rows = await asked.orderBy("asked_at", "desc").orderBy("id", "desc").execute();
  const stale = staleBefore(host).toISOString();
  return rows.map((row) =>
    shownMail(row, row.state === "sending" && row.asked_at < stale ? "unknown" : row.state),
  );
};
