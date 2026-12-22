// Avisos por permiso of the secrets (ADR-0049 §3.4, ADR-0047 §9, ADR-0056 §2): the kinds of notice this area leaves,
// shown at the place «secrets», joined with the other areas' in @shared/notices/noticeKinds. Their parameters are
// plain text, never an email nor a secret's value.
import type { NoticeKinds } from "@modules/notices/shared/types";

export const secretNoticeKinds = {} satisfies NoticeKinds;
