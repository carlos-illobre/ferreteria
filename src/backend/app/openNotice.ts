// Avisos por permiso (ADR-0047 §9): a use case leaves a notice of a kind with its plain-text parameters; who sees it
// and where comes from the kind (@shared/notices/noticeKinds), and it shows until it is noticeDays old.
import type { Kysely } from "kysely";
import type { NoticeKind, NoticeParams } from "@shared/notices/types";
import type { Database } from "@backend/db/schema";
import { newId } from "./newId";

export const openNotice = async <K extends NoticeKind>(
  db: Kysely<Database>,
  { kind, params, now }: { kind: K; params: NoticeParams<K>; now: Date },
): Promise<void> => {
  await db
    .insertInto("permission_notice")
    .values({ id: newId(now), kind, params: JSON.stringify(params), created_at: now.toISOString() })
    .execute();
};
