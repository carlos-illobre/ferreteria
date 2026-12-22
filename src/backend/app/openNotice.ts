// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): a use case leaves a notice of a kind with its plain-text parameters,
// in the transaction it passes; who sees it and where comes from the kind (@shared/notices/noticeKinds), and it shows
// until it is noticeDays old.
import type { Kysely } from "kysely";
import { addNotice } from "@modules/notices/server/addNotice";
import type { NoticeKind, NoticeParams } from "@shared/notices/types";
import type { Database } from "@backend/db/schema";
import { noticeSetup, noticesDb } from "./notices";

export const openNotice = async <K extends NoticeKind>(
  db: Kysely<Database>,
  { kind, params, now }: { kind: K; params: NoticeParams<K>; now: Date },
): Promise<void> => {
  await addNotice(noticesDb(db), noticeSetup, { kind, params, now });
};
