// RF-RS-40 ADR-0063: the links sent of a receipt and how each is.
import type { Kysely, Selectable } from "kysely";
import type { LinkState, SentLink } from "../shared/linkViews";
import { lastLink } from "./lastLink";
import type { PayslipTables } from "./tables";

type Link = Selectable<PayslipTables["payslip_link"]>;

const stateOf = (link: Link, last: string | undefined, now: string): LinkState => {
  if (link.id !== last || link.ended_at !== null) return "ended";
  return link.expires_at > now ? "live" : "expired";
};

export const readLinks = async (
  db: Kysely<PayslipTables>,
  receiptId: string,
  { now }: { now: string },
): Promise<SentLink[]> => {
  const links = await db.selectFrom("payslip_link").selectAll().where("receipt_id", "=", receiptId).execute();
  const last = await lastLink(db, receiptId);
  return links.map((link) => ({
    ...{ mailId: link.mail_id, state: stateOf(link, last, now) },
    ...{ expiresAt: link.expires_at, openedAt: link.opened_at },
  }));
};
