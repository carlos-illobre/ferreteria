// Where Ferrebress plugs in the notices module (ADR-0056 §2 and §3, ADR-0047 §9): its kinds, its ids (UUID v7) and
// the one place that hands Ferrebress's database to the module's type.
import type { Kysely } from "kysely";
import type { NoticeSetup } from "@modules/notices/server/noticeSetup";
import type { NoticesTables } from "@modules/notices/server/tables";
import { noticeKinds } from "@shared/notices/noticeKinds";
import type { Database } from "@backend/db/schema";
import { newId } from "./newId";

export const noticeSetup: NoticeSetup<typeof noticeKinds> = { kinds: noticeKinds, newId };

// The module types only its own table; Database holds it (db/schema.ts), but Kysely's types do not narrow.
export const noticesDb = (db: Kysely<Database>): Kysely<NoticesTables> =>
  db as unknown as Kysely<NoticesTables>;
