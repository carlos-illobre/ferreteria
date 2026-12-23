// Leaves one notice (ADR-0056 §2 and §3, ADR-0047 §9): one row in the database or transaction it gets, so it commits
// or rolls back with the operation that leaves it. The kind's type checks the parameters at compile time; what does
// not parse is skipped when read.
import type { Kysely } from "kysely";
import type { NoticeKinds, NoticeParamsOf } from "../shared/types";
import type { NoticeSetup } from "./noticeSetup";
import type { NoticesTables } from "./tables";

export const addNotice = async <Kinds extends NoticeKinds, K extends keyof Kinds & string>(
  db: Kysely<NoticesTables>,
  setup: NoticeSetup<Kinds>,
  { kind, params, now }: { kind: K; params: NoticeParamsOf<Kinds, K>; now: Date },
): Promise<void> => {
  await db
    .insertInto("permission_notice")
    .values({ id: setup.newId(now), kind, params: JSON.stringify(params), created_at: now.toISOString() })
    .execute();
};
