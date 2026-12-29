// The mails of a use and what it sent, the last one first (RF-CR-08). One on its way for longer than any send lasts shows as unknown.
import type { MailState, ShownMail } from "../shared/types";
import type { MailHost } from "./mailHost";
import type { MailerTables } from "./tables";

type Row = MailerTables["mail"];

// Twice what a send may take, for what goes on around it.
export const staleBefore = ({ clock, limits }: Pick<MailHost, "clock" | "limits">): Date =>
  new Date(clock().getTime() - limits.seconds * 2000);

const shownOf = (row: Row, state: MailState): ShownMail => ({
  id: row.id,
  state,
  failure: row.failure,
  to: row.to_address,
  subject: row.subject,
  attachmentName: row.attachment_name,
  askedAt: row.asked_at,
  endedAt: row.ended_at,
});

export const readMails = async (
  host: Pick<MailHost, "db" | "clock" | "limits">,
  { useId, targetId }: { useId: string; targetId: string | null },
): Promise<ShownMail[]> => {
  const rows = await host.db
    .selectFrom("mail")
    .selectAll()
    .where("use_id", "=", useId)
    .where("target_id", targetId === null ? "is" : "=", targetId)
    .orderBy("asked_at", "desc")
    .orderBy("id", "desc")
    .execute();
  const stale = staleBefore(host).toISOString();
  return rows.map((row) =>
    shownOf(row, row.state === "sending" && row.asked_at < stale ? "unknown" : row.state),
  );
};
